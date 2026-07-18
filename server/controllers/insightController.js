const Habit = require('../models/Habit');
const Insight = require('../models/Insight');
const computeWeeklyStats = require('../utils/computeWeeklyStats');
const generateWeeklyInsight = require('../utils/generateWeeklyInsight');

// Returns Monday 00:00 UTC of the week containing `date`.
// Using UTC (not local time) keeps the cache key stable regardless of which
// server region this deploys to.
function getWeekStart(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay(); // 0 = Sunday ... 6 = Saturday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday);
  return d;
}

exports.getWeeklyInsight = async (req, res) => {
  try {
    const weekStart = getWeekStart();
    const forceRefresh = req.query.refresh === 'true';

    if (!forceRefresh) {
      const cached = await Insight.findOne({ userId: req.user.userId, weekStart });
      if (cached) {
        return res.status(200).json({
          narrative: cached.narrative,
          stats: cached.stats,
          weekStart: cached.weekStart,
          cached: true,
        });
      }
    }

    const habits = await Habit.find({ userId: req.user.userId });
    const stats = computeWeeklyStats(habits);
    const narrative = await generateWeeklyInsight(stats);

    const saved = await Insight.findOneAndUpdate(
      { userId: req.user.userId, weekStart },
      { stats, narrative },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      narrative: saved.narrative,
      stats: saved.stats,
      weekStart: saved.weekStart,
      cached: false,
    });
  } catch (err) {
    console.error('Insight generation error:', err);
    return res.status(500).json({ message: 'Could not generate your weekly insight. Please try again.' });
  }
};
