const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// --- MOCK GENERATOR (no API cost, used when USE_MOCK_AI=true) ---
function mockGenerateWeeklyInsight(stats) {
  if (stats.totalHabits === 0) {
    return "You haven't added any habits yet. Add one above and check back next week for your first insight.";
  }

  const { totalCompletionsThisWeek, totalHabits, overallCompletionRate, mostConsistentHabit, needsAttentionHabit } = stats;

  let summary = `This week you logged ${totalCompletionsThisWeek} check-in${totalCompletionsThisWeek !== 1 ? 's' : ''} across ${totalHabits} habit${totalHabits !== 1 ? 's' : ''}, a ${overallCompletionRate}% overall completion rate.`;

  if (mostConsistentHabit) {
    summary += ` "${mostConsistentHabit.name}" is your strongest habit right now, with a ${mostConsistentHabit.streak}-day streak.`;
  }

  if (needsAttentionHabit && needsAttentionHabit.name !== mostConsistentHabit?.name) {
    summary += ` "${needsAttentionHabit.name}" could use more attention — only ${needsAttentionHabit.completionsThisWeek} check-in${needsAttentionHabit.completionsThisWeek !== 1 ? 's' : ''} logged this week.`;
  }

  return summary;
}

// --- REAL GENERATOR (calls Claude, used when USE_MOCK_AI is not 'true') ---
async function realGenerateWeeklyInsight(stats) {
  const systemPrompt = `You are a supportive habit-tracking coach.
You will be given a JSON object of PRE-COMPUTED statistics about a user's week.
Write a short, warm, natural-language summary of their week in 2-4 sentences.

STRICT RULES:
- Only reference numbers that literally appear in the JSON you are given.
- Never invent, estimate, or recalculate any number.
- Do not perform any math yourself — treat every number as already final.
- Plain prose only. No markdown, no bullet points, no headers.
- If totalHabits is 0, gently encourage the user to add their first habit instead of describing stats.`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    system: systemPrompt,
    messages: [{ role: 'user', content: JSON.stringify(stats) }],
  });

  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();

  if (!text) {
    throw new Error('AI_RESPONSE_EMPTY');
  }

  return text;
}

async function generateWeeklyInsight(stats) {
  if (process.env.USE_MOCK_AI === 'true') {
    return mockGenerateWeeklyInsight(stats);
  }
  return realGenerateWeeklyInsight(stats);
}

module.exports = generateWeeklyInsight;
