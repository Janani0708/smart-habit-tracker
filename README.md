# Smart Habit Tracker — MERN

A full-stack habit tracker with JWT authentication, streak tracking, natural-language
habit creation via Claude, and an AI-narrated weekly insight generator.

## Architecture

```
client (React + Vite)                server (Express + MongoDB)
┌─────────────────────┐              ┌──────────────────────────────┐
│ Login / Signup       │──POST──────▶│ /api/auth/*                  │
│ ProtectedRoute       │  JWT in     │   authController → User model│
│ Dashboard            │  localStor. │                               │
│  - habit CRUD        │──REST──────▶│ /api/habits/*                │
│  - natural language  │──POST──────▶│ /api/habits/parse             │
│    habit creation     │             │   → parseHabitInput.js       │
│  - weekly insight     │──GET───────▶│ /api/insights/weekly          │
│    card               │             │   → computeWeeklyStats.js     │
└─────────────────────┘              │   → generateWeeklyInsight.js  │
                                       │   → Insight model (cache)     │
                                       └──────────────────────────────┘
                                                      │
                                                      ▼
                                          MongoDB Atlas (User, Habit, Insight)
```

**Key architectural decision — AI never does math.** Both AI features (`parseHabitInput.js`,
`generateWeeklyInsight.js`) follow the same rule: any numeric claim (streaks, percentages,
counts) is computed deterministically in plain JavaScript *before* Claude sees it. Claude is
only ever asked to structure or narrate numbers it's handed — never to calculate them. This
eliminates hallucinated statistics and keeps token usage low, since the model doesn't need
raw historical data, just a small summary object.

**Mock/real AI split.** Every AI-calling function checks `USE_MOCK_AI` and calls either a
free heuristic implementation or the real Claude API, both returning an identical shape.
This means the entire app is developable and demoable with zero API cost, and flipping one
env var switches to the real model with no code changes anywhere else.

## Features

- JWT authentication (signup/login), passwords hashed with bcrypt
- Ownership-scoped CRUD — every habit query is filtered by `userId` from the verified token, not a client-supplied ID (prevents IDOR)
- Streak tracking (current streak, best streak, weekly grid) computed client-side from `completedDates`
- Natural-language habit creation (`POST /habits/parse`) with a gibberish-input heuristic filter
- Weekly AI-narrated insight generator with MongoDB caching (one insight per user per calendar week, with a `?refresh=true` cache-bypass)
- Idempotent completion marking — a habit can only be marked done once per day server-side, regardless of how many times the request is sent

## Local development

**Server**
```bash
cd server
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, ANTHROPIC_API_KEY
npm install
npm run start           # or: node index.js
```

**Client**
```bash
cd client
cp .env.example .env    # leave VITE_API_URL blank for local dev
npm install
npm run dev
```

The client defaults to `http://localhost:5000/api` and the server defaults to allowing
`http://localhost:5173` via CORS — no env vars are required for local dev beyond `MONGO_URI`,
`JWT_SECRET`, and `ANTHROPIC_API_KEY` (or leave `USE_MOCK_AI=true` and skip the API key
entirely).

## Deployment

This is a two-service deployment: backend on Render, frontend on Vercel, database already
on MongoDB Atlas.

### 1. MongoDB Atlas
- You already have this set up. Before deploying, add `0.0.0.0/0` to your Atlas IP
  whitelist (Network Access tab) — Render's outbound IPs aren't static on the free tier,
  so a fixed whitelist entry won't work. This trades a little security for functionality;
  for a portfolio project this tradeoff is fine and worth being able to explain in an
  interview. A paid Atlas tier supports a static IP if you want to avoid this later.

### 2. Backend → Render
- Push this repo to GitHub (`node_modules` and `.env` are already gitignored)
- In Render: New → Blueprint → point at your repo. `render.yaml` at the project root
  defines the service automatically.
- Render will prompt for the env vars marked `sync: false` in `render.yaml`:
  `MONGO_URI`, `JWT_SECRET`, `ANTHROPIC_API_KEY`, `CLIENT_URL` (fill this in *after* step 3,
  once you have your Vercel URL)
- Confirm it's live: `https://<your-service>.onrender.com/api/health` should return
  `{"status":"ok","db":"connected"}`

### 3. Frontend → Vercel
- Import the repo in Vercel, set **Root Directory** to `client`
- Add env var `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
- Deploy. `vercel.json` handles SPA routing so refreshing on `/dashboard` doesn't 404.

### 4. Close the loop
- Go back to Render, set `CLIENT_URL` to your Vercel URL, redeploy the backend
  (this is what makes CORS accept requests from your live frontend instead of only localhost)

### Production checklist
- [ ] `NODE_ENV=production` set on Render (hides stack traces from error responses)
- [ ] `USE_MOCK_AI=true` unless you have Anthropic API billing set up — real calls cost money per request
- [ ] `CLIENT_URL` on Render matches your exact Vercel URL (no trailing slash)
- [ ] `VITE_API_URL` on Vercel points at Render, includes `/api`
- [ ] Atlas Network Access allows Render's traffic (`0.0.0.0/0`, see above)

## Known limitations / things to explain if asked in an interview

- `computeWeeklyStats.js`'s streak calculation is duplicated from `client/src/utils/streaks.js`
  rather than shared, since client and server deploy separately with no shared package set up.
  In a larger codebase this would be a `/packages/shared` workspace.
- Free-tier Render instances spin down after inactivity — the first request after idle can
  take ~30-60s to respond while the instance cold-starts. This is a hosting tier limitation,
  not an application bug.
- No automated test suite yet — testing has been manual (see the testing checklist from prior review).
