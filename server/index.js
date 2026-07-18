require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB connection error:", err));

// CORS: in dev, CLIENT_URL is usually unset, so we fall back to allowing
// the Vite dev server. In production, set CLIENT_URL to your deployed
// frontend's exact origin (e.g. https://your-app.vercel.app) — leaving
// this wide open in production lets any website make authenticated
// requests against a logged-in user's browser.
const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";
app.use(cors({ origin: allowedOrigin }));

app.use(express.json());

// Rate limiting: /auth is brute-forceable (password guessing), and
// /habits/parse + /insights/weekly both call a paid AI API per request, so
// both need a ceiling independent of normal CRUD traffic.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { message: "Too many attempts. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30,
  message: { message: "Too many AI requests this hour. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

const authRoutes = require("./routes/authRoutes");
const habitRoutes = require("./routes/habitRoutes");
const insightRoutes = require("./routes/insightRoutes");

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/habits/parse", aiLimiter); // applies only to this sub-path before habitRoutes handles it
app.use("/api/habits", habitRoutes);
app.use("/api/insights", aiLimiter, insightRoutes);

app.get("/", (req, res) => {
  res.send("Server is running!");
});

// Health check — hosting platforms (Render, Railway, etc.) poll an endpoint
// like this to know whether to keep the instance alive or restart it.
app.get("/api/health", (req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  res.status(200).json({ status: "ok", db: dbState });
});

// 404 handler — must sit after every real route but before errorHandler.
// Without this, an unmatched route (typo'd endpoint, old frontend build)
// falls through to Express's default HTML 404 page instead of clean JSON.
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

const errorHandler = require("./middleware/errorHandler");
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
