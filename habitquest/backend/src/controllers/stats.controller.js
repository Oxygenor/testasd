const pool = require('../config/db');
const { calcLevel } = require('../services/gamification.service');

// GET /api/stats
const getStats = async (req, res) => {
  try {
    const userRes = await pool.query('SELECT points FROM users WHERE id = $1', [req.userId]);
    const points = userRes.rows[0].points;
    const level = calcLevel(points);

    const habitsRes = await pool.query(
      'SELECT COUNT(*) as total, SUM(streak) as total_streak, SUM(total_count) as total_done, MAX(best_streak) as best_streak FROM habits WHERE user_id = $1 AND is_archived = FALSE',
      [req.userId]
    );
    const h = habitsRes.rows[0];

    // Активність за останні 12 тижнів
    const activityRes = await pool.query(
      `SELECT DATE_TRUNC('week', log_date) as week, COUNT(*) as count
       FROM habit_logs WHERE user_id = $1 AND completed = TRUE AND log_date >= NOW() - INTERVAL '12 weeks'
       GROUP BY week ORDER BY week`,
      [req.userId]
    );

    // Heatmap — останні 365 днів
    const heatmapRes = await pool.query(
      `SELECT log_date::text, COUNT(*) as count
       FROM habit_logs WHERE user_id = $1 AND completed = TRUE AND log_date >= NOW() - INTERVAL '365 days'
       GROUP BY log_date ORDER BY log_date`,
      [req.userId]
    );

    // Completion rate за останні 30 днів
    const totalHabits = parseInt(h.total) || 0;
    const last30Res = await pool.query(
      `SELECT COUNT(*) as done FROM habit_logs
       WHERE user_id = $1 AND completed = TRUE AND log_date >= NOW() - INTERVAL '30 days'`,
      [req.userId]
    );
    const done30 = parseInt(last30Res.rows[0].done);
    const possible30 = totalHabits * 30;
    const completionRate = possible30 > 0 ? Math.round((done30 / possible30) * 100) : 0;

    res.json({
      stats: {
        points,
        level,
        activeHabits: totalHabits,
        totalCompletions: parseInt(h.total_done) || 0,
        bestStreak: parseInt(h.best_streak) || 0,
        completionRate,
      },
      activity: activityRes.rows,
      heatmap: heatmapRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

// GET /api/achievements
const getAchievements = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, ua.earned_at
       FROM achievements a
       LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = $1
       ORDER BY ua.earned_at NULLS LAST, a.id`,
      [req.userId]
    );
    res.json({ achievements: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

module.exports = { getStats, getAchievements };
