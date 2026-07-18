const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const VALID_FREQUENCIES = ['daily', 'weekly', 'weekdays', 'custom'];

function isGibberish(text) {
  const letters = text.replace(/[^a-z]/g, '');
  if (letters.length === 0) return true;

  const vowels = (letters.match(/[aeiou]/g) || []).length;
  const vowelRatio = vowels / letters.length;

  const consonantRuns = letters.split(/[aeiou]/);
  const longestConsonantRun = Math.max(...consonantRuns.map((run) => run.length));

  if (vowelRatio < 0.15) return true;
  if (longestConsonantRun >= 5) return true;
  return false;
}

// --- MOCK PARSER (no API cost, used when USE_MOCK_AI=true) ---
function mockParseHabitInput(rawText) {
  const text = rawText.trim().toLowerCase();

  if (text.length === 0 || text.length > 100 || isGibberish(text)) {
    throw new Error('NOT_A_HABIT');
  }

  let frequency = 'daily';
  let targetDays = 7;

  const numberMatch = text.match(/(\d+)\s*x/);
  if (numberMatch) {
    targetDays = Math.min(7, Math.max(1, parseInt(numberMatch[1], 10)));
    frequency = 'custom';
  } else if (text.includes('weekday')) {
    frequency = 'weekdays';
    targetDays = 5;
  } else if (text.includes('week')) {
    frequency = 'weekly';
    targetDays = 1;
  } else if (text.includes('daily') || text.includes('every day')) {
    frequency = 'daily';
    targetDays = 7;
  }

  let name = text
    .replace(/\d+\s*x/g, '')
    .replace(/a week|per week|weekly|weekdays|daily|every day/g, '')
    .trim();

  name = name.charAt(0).toUpperCase() + name.slice(1);

  if (!name) throw new Error('NOT_A_HABIT');

  return { name, frequency, targetDays };
}

async function realParseHabitInput(rawText) {
  const systemPrompt = `You convert a user's natural language habit description into structured JSON.
Return ONLY valid JSON. No explanation, no markdown code fences, no extra text.
The JSON must have exactly these keys:
- "name": string, a short habit name (e.g. "Meditate")
- "frequency": one of "daily", "weekly", "weekdays", "custom"
- "targetDays": integer, how many days per week the habit should be done (1-7)

If the input is not a habit description at all, return: {"error": "not_a_habit"}`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 200,
    system: systemPrompt,
    messages: [{ role: 'user', content: rawText }],
  });

  const rawOutput = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');

  let parsed;
  try {
    parsed = JSON.parse(rawOutput);
  } catch (err) {
    throw new Error('AI_RESPONSE_NOT_JSON');
  }

  if (parsed.error === 'not_a_habit') {
    throw new Error('NOT_A_HABIT');
  }

  if (
    typeof parsed.name !== 'string' ||
    parsed.name.trim().length === 0 ||
    !VALID_FREQUENCIES.includes(parsed.frequency) ||
    !Number.isInteger(parsed.targetDays) ||
    parsed.targetDays < 1 ||
    parsed.targetDays > 7
  ) {
    throw new Error('AI_RESPONSE_INVALID_SHAPE');
  }

  return {
    name: parsed.name.trim(),
    frequency: parsed.frequency,
    targetDays: parsed.targetDays,
  };
}

async function parseHabitInput(rawText) {
  if (process.env.USE_MOCK_AI === 'true') {
    return mockParseHabitInput(rawText);
  }
  return realParseHabitInput(rawText);
}

module.exports = parseHabitInput;