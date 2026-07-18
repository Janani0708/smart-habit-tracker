const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Habit name is required'],
    trim: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'weekdays', 'custom'],
    default: 'daily'
  },
  targetDays: {
    type: Number,
    min: 1,
    max: 7,
    default: 7
  },
  completedDates: {
    type: [Date],
    default: []
  }
}, { timestamps: true }); // auto adds createdAt, updatedAt

module.exports = mongoose.model('Habit', habitSchema);