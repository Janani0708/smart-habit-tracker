import { useState, useEffect } from 'react';
import api from '../services/api';
import { parseHabit, getWeeklyInsight } from '../services/api';
import Button from '../components/Button';
import Input from '../components/Input';
import {
  calculateStreak,
  calculateBestStreak,
  getWeeklyView,
  calculateStats,
} from '../utils/streaks';

function Dashboard() {
  const name = localStorage.getItem('name');
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [habitName, setHabitName] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [formError, setFormError] = useState('');

  const [nlInput, setNlInput] = useState('');
  const [nlLoading, setNlLoading] = useState(false);
  const [nlError, setNlError] = useState('');

  const [insight, setInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(true);
  const [insightError, setInsightError] = useState('');

  useEffect(() => {
    const fetchHabits = async () => {
      try {
        const response = await api.get('/habits');
        setHabits(response.data);
      } catch (err) {
        console.error('Failed to fetch habits:', err);
        setError('Could not load habits. Try refreshing.');
      } finally {
        setLoading(false);
      }
    };

    fetchHabits();
  }, []);

  useEffect(() => {
    const fetchInsight = async () => {
      try {
        const response = await getWeeklyInsight();
        setInsight(response.data);
      } catch (err) {
        console.error('Failed to fetch weekly insight:', err);
        setInsightError('Could not load your weekly insight.');
      } finally {
        setInsightLoading(false);
      }
    };

    fetchInsight();
  }, []);

  const handleRefreshInsight = async () => {
    setInsightLoading(true);
    setInsightError('');
    try {
      const response = await getWeeklyInsight(true);
      setInsight(response.data);
    } catch (err) {
      console.error('Failed to refresh weekly insight:', err);
      setInsightError('Could not refresh your weekly insight.');
    } finally {
      setInsightLoading(false);
    }
  };

  const handleCreateHabit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!habitName.trim()) {
      setFormError('Habit name is required.');
      return;
    }

    try {
      const response = await api.post('/habits', {
        name: habitName,
        frequency: frequency,
      });

      setHabits([...habits, response.data]);
      setHabitName('');
      setFrequency('daily');
    } catch (err) {
      console.error('Failed to create habit:', err);
      setFormError('Could not create habit. Try again.');
    }
  };

  const isCompletedToday = (completedDates) => {
    const today = new Date().toDateString();
    return completedDates.some(
      (date) => new Date(date).toDateString() === today
    );
  };

  const handleMarkComplete = async (habitId) => {
    try {
      const response = await api.patch(`/habits/${habitId}/complete`);
      setHabits(habits.map((habit) =>
        habit._id === habitId ? response.data : habit
      ));
    } catch (err) {
      console.error('Failed to mark habit complete:', err);
    }
  };

  const handleDeleteHabit = async (habitId) => {
    try {
      await api.delete(`/habits/${habitId}`);
      setHabits(habits.filter((habit) => habit._id !== habitId));
    } catch (err) {
      console.error('Failed to delete habit:', err);
    }
  };

  const handleNaturalLanguageSubmit = async () => {
    if (!nlInput.trim()) return;
    setNlLoading(true);
    setNlError('');
    try {
      const res = await parseHabit(nlInput);
      setHabits((prev) => [...prev, res.data]);
      setNlInput('');
    } catch (err) {
      setNlError(err.response?.data?.message || 'Something went wrong.');
    } finally {
      setNlLoading(false);
    }
  };

  const stats = calculateStats(habits);

  return (
    <div className="dashboard">
      <h1>Welcome, {name}</h1>

      {!loading && !error && habits.length > 0 && (
        <div className="stats-bar">
          <div className="stat">
            <span className="stat-value">{stats.totalHabits}</span>
            <span className="stat-label">Habits</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.totalCompletions}</span>
            <span className="stat-label">Total check-ins</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.averageStreak}</span>
            <span className="stat-label">Avg streak</span>
          </div>
        </div>
      )}

      <div className="insight-card">
        <div className="insight-header">
          <h2>Weekly Insight</h2>
          {insight?.cached && <span className="insight-badge">cached</span>}
        </div>

        {insightLoading && <p className="insight-loading">Generating your insight...</p>}
        {insightError && <p className="form-error">{insightError}</p>}

        {!insightLoading && !insightError && insight && (
          <>
            <p className="insight-narrative">{insight.narrative}</p>

            {insight.stats?.weekdayBreakdown?.length > 0 && (
              <div className="insight-breakdown">
                {insight.stats.weekdayBreakdown.map((d) => (
                  <div key={d.day} className="insight-day">
                    <div className="insight-bar-track">
                      <div className="insight-bar" style={{ height: `${d.percent}%` }} />
                    </div>
                    <span className="insight-day-label">{d.day}</span>
                  </div>
                ))}
              </div>
            )}

            <Button variant="secondary" onClick={handleRefreshInsight} disabled={insightLoading}>
              Refresh insight
            </Button>
          </>
        )}
      </div>

      <div className="nl-habit-input">
        <Input
          type="text"
          value={nlInput}
          onChange={(e) => setNlInput(e.target.value)}
          placeholder="e.g. meditate 3x a week"
          disabled={nlLoading}
        />
        <Button onClick={handleNaturalLanguageSubmit} disabled={nlLoading}>
          {nlLoading ? 'Thinking...' : 'Add with AI'}
        </Button>
      </div>
      {nlError && <p className="form-error">{nlError}</p>}

      <form onSubmit={handleCreateHabit} className="habit-form">
        <Input
          type="text"
          name="habitName"
          placeholder="Habit name"
          value={habitName}
          onChange={(e) => setHabitName(e.target.value)}
        />
        <Input as="select" name="frequency" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="weekdays">Weekdays</option>
          <option value="weekly">Weekly</option>
          <option value="custom">Custom</option>
        </Input>
        <Button type="submit">Add Habit</Button>
      </form>
      {formError && <p className="form-error">{formError}</p>}

      {loading && (
        <div className="loading-state">
          <span className="spinner" />
          <span>Loading habits...</span>
        </div>
      )}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && habits.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">✦</div>
          <p>No habits yet. Create your first one above.</p>
        </div>
      )}

      <ul className="habit-list">
        {habits.map((habit) => {
          const doneToday = isCompletedToday(habit.completedDates);
          const streak = calculateStreak(habit.completedDates);
          const bestStreak = calculateBestStreak(habit.completedDates);
          const weekView = getWeeklyView(habit.completedDates);

          return (
            <li key={habit._id} className="habit-item">
              <div className="habit-info">
                <span
                  className="habit-name"
                  style={{ textDecoration: doneToday ? 'line-through' : 'none' }}
                >
                  {habit.name} — {habit.frequency}
                </span>

                <div className="habit-meta">
                  <span>🔥 {streak} day{streak !== 1 ? 's' : ''}</span>
                  <span>🏆 Best: {bestStreak} day{bestStreak !== 1 ? 's' : ''}</span>
                </div>

                <div className="week-grid">
                  {weekView.map((day) => (
                    <div
                      key={day.key}
                      className={`week-day ${day.completed ? 'completed' : ''}`}
                      title={day.date.toDateString()}
                    >
                      {day.label[0]}
                    </div>
                  ))}
                </div>
              </div>

              <div className="habit-actions">
                <Button
                  onClick={() => handleMarkComplete(habit._id)}
                  disabled={doneToday}
                >
                  {doneToday ? 'Done Today ✓' : 'Mark Done'}
                </Button>
                <Button
                  variant="danger"
                  onClick={() => handleDeleteHabit(habit._id)}
                >
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default Dashboard;