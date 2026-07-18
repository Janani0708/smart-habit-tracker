// Current streak — consecutive days completed, counting back from today.
// Today not being completed yet does not break an active streak.
export function calculateStreak(completedDates) {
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

// Best streak ever — longest unbroken run anywhere in the habit's full history.
export function calculateBestStreak(completedDates) {
  if (completedDates.length === 0) return 0;

  const uniqueDays = [...new Set(
    completedDates.map((date) => new Date(date).toDateString())
  )]
    .map((str) => new Date(str))
    .sort((a, b) => a - b);

  let longest = 1;
  let current = 1;

  for (let i = 1; i < uniqueDays.length; i++) {
    const diffInDays = (uniqueDays[i] - uniqueDays[i - 1]) / (1000 * 60 * 60 * 24);

    if (diffInDays === 1) {
      current++;
    } else {
      current = 1;
    }

    longest = Math.max(longest, current);
  }

  return longest;
}

// Last 7 days (oldest to newest) with completion status — powers the week grid.
export function getWeeklyView(completedDates) {
  const completedSet = new Set(
    completedDates.map((date) => new Date(date).toDateString())
  );

  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    days.push({
      key: date.toDateString(),
      date,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      completed: completedSet.has(date.toDateString()),
    });
  }

  return days;
}

// Overall stats across every habit — total habits, total completions,
// and the average current streak. Takes the full habits array from Dashboard.
export function calculateStats(habits) {
  const totalHabits = habits.length;

  const totalCompletions = habits.reduce(
    (sum, habit) => sum + habit.completedDates.length,
    0
  );

  const averageStreak =
    totalHabits === 0
      ? 0
      : Math.round(
          habits.reduce(
            (sum, habit) => sum + calculateStreak(habit.completedDates),
            0
          ) / totalHabits
        );

  return { totalHabits, totalCompletions, averageStreak };
}