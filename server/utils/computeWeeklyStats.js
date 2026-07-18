// All stats here are computed with plain JS math — no AI involved.
// This is deliberate: numeric claims (streaks, percentages) must never come
// from a language model, because LLMs are not reliable at exact arithmetic
// and can silently hallucinate a plausible-looking wrong number.
// generateWeeklyInsight.js takes the OUTPUT of this file and only narrates it.

function toDateOnly(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getLastNDates(n) {
  const dates = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = toDateOnly(new Date());
    d.setDate(d.getDate() - i);
    dates.push(d);
  }
  return dates;
}

// Duplicated from client/src/utils/streaks.js on purpose: client and server
// run in separate deploy targets (Vercel vs Render) with no shared package
// set up yet. In a larger codebase this would live in a shared /common
// package. Flagging the duplication here is itself a legitimate interview
// talking point about tradeoffs under time constraints.
function calculateCurrentStreak(completedDates) {
  const completedSet = new Set(
    completedDates.map((date) => new Date(date).toDateString())
  );

  let streak = 0;
  let cursor = new Date();

  if (!completedSet.has(cursor.toDateString())) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (completedSet.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function computeWeeklyStats(habits) {
  const totalHabits = habits.length;

  if (totalHabits === 0) {
    return {
      totalHabits: 0,
      totalCompletionsThisWeek: 0,
      overallCompletionRate: 0,
      weekdayBreakdown: [],
      mostConsistentHabit: null,
      needsAttentionHabit: null,
    };
  }

  const last7 = getLastNDates(7);

  const weekdayBreakdown = last7.map((date) => {
    const completedCount = habits.filter((h) =>
      h.completedDates.some(
        (d) => new Date(d).toDateString() === date.toDateString()
      )
    ).length;

    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      completedCount,
      totalHabits,
      percent: Math.round((completedCount / totalHabits) * 100),
    };
  });

  const totalCompletionsThisWeek = weekdayBreakdown.reduce(
    (sum, d) => sum + d.completedCount,
    0
  );

  const overallCompletionRate = Math.round(
    (totalCompletionsThisWeek / (totalHabits * 7)) * 100
  );

  const perHabitStats = habits.map((h) => {
    const streak = calculateCurrentStreak(h.completedDates);
    const completionsThisWeek = last7.filter((date) =>
      h.completedDates.some(
        (d) => new Date(d).toDateString() === date.toDateString()
      )
    ).length;
    return { name: h.name, streak, completionsThisWeek };
  });

  const mostConsistentHabit = perHabitStats.reduce(
    (best, h) => (!best || h.streak > best.streak ? h : best),
    null
  );

  const needsAttentionHabit = perHabitStats.reduce(
    (worst, h) =>
      !worst || h.completionsThisWeek < worst.completionsThisWeek ? h : worst,
    null
  );

  return {
    totalHabits,
    totalCompletionsThisWeek,
    overallCompletionRate,
    weekdayBreakdown,
    mostConsistentHabit,
    needsAttentionHabit,
  };
}

module.exports = computeWeeklyStats;
