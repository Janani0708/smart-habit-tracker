const mongoose = require('mongoose');

const insightSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Monday 00:00 UTC of the week this insight covers.
    // This is the cache key: one insight per user per calendar week.
    weekStart: {
      type: Date,
      required: true,
    },
    stats: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    narrative: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// Compound unique index: makes "do we already have this user's insight for
// this week" a single indexed lookup instead of a collection scan, and lets
// findOneAndUpdate(..., { upsert: true }) be used safely without racing
// into duplicate cache rows.
insightSchema.index({ userId: 1, weekStart: 1 }, { unique: true });

module.exports = mongoose.model('Insight', insightSchema);
