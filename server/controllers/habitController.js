const Habit = require('../models/Habit');
const parseHabitInput = require('../utils/parseHabitInput');

// Same defaults the AI parser uses for each frequency, so a habit created
// manually and a habit created via natural language end up with the same
// targetDays instead of silently diverging (both used to default to 7).
const DEFAULT_TARGET_DAYS = {
  daily: 7,
  weekdays: 5,
  weekly: 1,
  custom: 7,
};

exports.createHabit = async (req, res) => {
  try {
    const { name, frequency, targetDays } = req.body;
    const habit = await Habit.create({
      name,
      frequency,
      targetDays: targetDays ?? DEFAULT_TARGET_DAYS[frequency] ?? 7,
      userId: req.user.userId
    });
    res.status(201).json(habit);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getHabits = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.userId });
    res.status(200).json(habits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!habit) return res.status(404).json({ message: 'Habit not found' });
    res.status(200).json(habit);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });
    res.status(200).json({ message: 'Habit deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markComplete = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    const today = new Date();
    const alreadyDoneToday = habit.completedDates.some(
      (date) => new Date(date).toDateString() === today.toDateString()
    );

    // Idempotent: calling this twice in one day should not push a second
    // entry. The frontend disables the "Mark Done" button once doneToday,
    // but that's client-side only — this is the enforcement that actually
    // guarantees one completion per habit per day, regardless of how the
    // request arrives.
    if (!alreadyDoneToday) {
      habit.completedDates.push(today);
      await habit.save();
    }

    res.status(200).json(habit);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.createHabitFromText = async (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ message: 'Please describe a habit.' });
  }

  try {
    const habitData = await parseHabitInput(text);

    const habit = new Habit({
      userId: req.user.userId,
      name: habitData.name,
      frequency: habitData.frequency,
      targetDays: habitData.targetDays,
      completedDates: [],
    });

    await habit.save();
    return res.status(201).json(habit);
  } catch (err) {
    if (err.message === 'NOT_A_HABIT') {
      return res.status(422).json({ message: "That doesn't look like a habit. Try something like 'meditate 3x a week'." });
    }
    if (err.message === 'AI_RESPONSE_NOT_JSON' || err.message === 'AI_RESPONSE_INVALID_SHAPE') {
      return res.status(502).json({ message: 'Could not understand that habit. Please try rephrasing.' });
    }
    console.error('Habit parse error:', err);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};