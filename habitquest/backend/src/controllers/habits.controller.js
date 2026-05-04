const pool = require('../config/db');
const { awardPoints, checkAndGrantAchievements } = require('../services/gamification.service');

// GET /api/habits
const getHabits = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `SELECT h.*,
        COALESCE(hl.completed, FALSE) as done_today,
        hl.points_earned as today_points
       FROM habits h
       LEFT JOIN habit_logs hl ON hl.habit_id = h.id AND hl.log_date = $2
       WHERE h.user_id = $1 AND h.is_archived = FALSE
       ORDER BY h.created_at ASC`,
      [req.userId, today]
    );
    res.json({ habits: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

// POST /api/habits
const createHabit = async (req, res) => {
  const { name, description, icon, color, frequency, target_days } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO habits (user_id, name, description, icon, color, frequency, target_days)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [req.userId, name, description || '', icon || '⭐', color || '#6366f1',
       frequency || 'daily', target_days || [0,1,2,3,4,5,6]]
    );
    // Перевіряємо досягнення за створення звичок
    const newAchievements = await checkAndGrantAchievements(req.userId);
    res.status(201).json({ habit: result.rows[0], newAchievements });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

// PATCH /api/habits/:id
const updateHabit = async (req, res) => {
  const { id } = req.params;
  const { name, description, icon, color, frequency, target_days } = req.body;
  try {
    const check = await pool.query('SELECT id FROM habits WHERE id = $1 AND user_id = $2', [id, req.userId]);
    if (check.rows.length === 0) return res.status(404).json({ message: 'Звичку не знайдено' });

    const result = await pool.query(
      `UPDATE habits SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        icon = COALESCE($3, icon),
        color = COALESCE($4, color),
        frequency = COALESCE($5, frequency),
        target_days = COALESCE($6, target_days),
        updated_at = NOW()
       WHERE id = $7 AND user_id = $8 RETURNING *`,
      [name, description, icon, color, frequency, target_days, id, req.userId]
    );
    res.json({ habit: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

// DELETE /api/habits/:id
const deleteHabit = async (req, res) => {
  const { id } = req.params;
  try {
    const check = await pool.query('SELECT id FROM habits WHERE id = $1 AND user_id = $2', [id, req.userId]);
    if (check.rows.length === 0) return res.status(404).json({ message: 'Звичку не знайдено' });
    await pool.query('UPDATE habits SET is_archived = TRUE WHERE id = $1', [id]);
    res.json({ message: 'Звичку архівовано' });
  } catch (err) {
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

// POST /api/habits/:id/complete
const completeHabit = async (req, res) => {
  const { id } = req.params;
  const today = new Date().toISOString().split('T')[0];
  try {
    const habitRes = await pool.query(
      'SELECT * FROM habits WHERE id = $1 AND user_id = $2 AND is_archived = FALSE',
      [id, req.userId]
    );
    if (habitRes.rows.length === 0) return res.status(404).json({ message: 'Звичку не знайдено' });
    const habit = habitRes.rows[0];

    // Перевірити чи вже виконана сьогодні
    const existing = await pool.query(
      'SELECT * FROM habit_logs WHERE habit_id = $1 AND log_date = $2',
      [id, today]
    );

    let done = true;
    let newStreak = habit.streak;
    let gamificationResult = null;

    if (existing.rows.length > 0 && existing.rows[0].completed) {
      // Скасувати виконання
      await pool.query('DELETE FROM habit_logs WHERE habit_id = $1 AND log_date = $2', [id, today]);
      // Зменшити стрік (спрощено: просто перерахувати)
      newStreak = Math.max(0, habit.streak - 1);
      await pool.query(
        'UPDATE habits SET streak = $1, updated_at = NOW() WHERE id = $2',
        [newStreak, id]
      );
      // Повернути бали (спрощено: -10)
      await pool.query('UPDATE users SET points = GREATEST(0, points - 10) WHERE id = $1', [req.userId]);
      done = false;
    } else {
      // Відмітити як виконану
      // Розрахувати новий стрік
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const yesterdayLog = await pool.query(
        'SELECT * FROM habit_logs WHERE habit_id = $1 AND log_date = $2 AND completed = TRUE',
        [id, yesterday]
      );
      newStreak = yesterdayLog.rows.length > 0 ? habit.streak + 1 : 1;
      const bestStreak = Math.max(newStreak, habit.best_streak || 0);

      // Нарахувати бали
      gamificationResult = await awardPoints(req.userId, id, newStreak);

      await pool.query(
        `INSERT INTO habit_logs (habit_id, user_id, log_date, completed, points_earned)
         VALUES ($1, $2, $3, TRUE, $4)
         ON CONFLICT (habit_id, log_date) DO UPDATE SET completed = TRUE, points_earned = $4`,
        [id, req.userId, today, gamificationResult.points]
      );

      await pool.query(
        `UPDATE habits SET streak = $1, best_streak = $2, total_count = total_count + 1, updated_at = NOW()
         WHERE id = $3`,
        [newStreak, bestStreak, id]
      );
      done = true;
    }

    // Оновлена звичка
    const updated = await pool.query('SELECT * FROM habits WHERE id = $1', [id]);
    res.json({
      habit: updated.rows[0],
      done,
      gamification: gamificationResult,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

// GET /api/habits/:id/stats
const getHabitStats = async (req, res) => {
  const { id } = req.params;
  try {
    const check = await pool.query('SELECT * FROM habits WHERE id = $1 AND user_id = $2', [id, req.userId]);
    if (check.rows.length === 0) return res.status(404).json({ message: 'Звичку не знайдено' });

    // Останні 365 днів
    const logs = await pool.query(
      `SELECT log_date, completed FROM habit_logs
       WHERE habit_id = $1 AND log_date >= NOW() - INTERVAL '365 days'
       ORDER BY log_date`,
      [id]
    );
    res.json({ habit: check.rows[0], logs: logs.rows });
  } catch (err) {
    res.status(500).json({ message: 'Помилка сервера' });
  }
};

module.exports = { getHabits, createHabit, updateHabit, deleteHabit, completeHabit, getHabitStats };
