const pool = require('../config/db');

const LEVELS = [0, 100, 250, 500, 900, 1500, 2500, 4000, 6000, 9000, 13000];

function calcLevel(points) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (points >= LEVELS[i]) return i + 1;
  }
  return 1;
}

function calcPoints(streak) {
  // Базово 10 балів + бонус за стрік
  const multiplier = streak >= 30 ? 3 : streak >= 14 ? 2 : streak >= 7 ? 1.5 : 1;
  return Math.round(10 * multiplier);
}

async function checkAndGrantAchievements(userId) {
  const newAchievements = [];

  // Отримати поточний стан користувача
  const userRes = await pool.query('SELECT points, level FROM users WHERE id = $1', [userId]);
  const user = userRes.rows[0];

  // Загальна кількість виконань
  const logsRes = await pool.query(
    'SELECT COUNT(*) as total FROM habit_logs WHERE user_id = $1 AND completed = TRUE',
    [userId]
  );
  const totalCompletions = parseInt(logsRes.rows[0].total);

  // Кількість активних звичок
  const habitsRes = await pool.query(
    'SELECT COUNT(*) as total, MAX(streak) as max_streak FROM habits WHERE user_id = $1 AND is_archived = FALSE',
    [userId]
  );
  const activeHabits = parseInt(habitsRes.rows[0].total);
  const maxStreak = parseInt(habitsRes.rows[0].max_streak || 0);

  // Кількість створених звичок (всього)
  const allHabitsRes = await pool.query(
    'SELECT COUNT(*) as total FROM habits WHERE user_id = $1',
    [userId]
  );
  const totalHabitsCreated = parseInt(allHabitsRes.rows[0].total);

  // Всі досягнення
  const allAchievements = await pool.query('SELECT * FROM achievements');
  // Вже отримані
  const earnedRes = await pool.query(
    'SELECT achievement_id FROM user_achievements WHERE user_id = $1',
    [userId]
  );
  const earnedIds = new Set(earnedRes.rows.map(r => r.achievement_id));

  for (const ach of allAchievements.rows) {
    if (earnedIds.has(ach.id)) continue;
    const cond = ach.condition;
    let met = false;

    if (cond.type === 'total_completions' && totalCompletions >= cond.value) met = true;
    if (cond.type === 'streak' && maxStreak >= cond.value) met = true;
    if (cond.type === 'active_habits' && activeHabits >= cond.value) met = true;
    if (cond.type === 'habits_created' && totalHabitsCreated >= cond.value) met = true;
    if (cond.type === 'level' && calcLevel(user.points) >= cond.value) met = true;
    if (cond.type === 'points' && user.points >= cond.value) met = true;

    if (met) {
      await pool.query(
        'INSERT INTO user_achievements (user_id, achievement_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [userId, ach.id]
      );
      newAchievements.push(ach);
    }
  }

  return newAchievements;
}

async function awardPoints(userId, habitId, streak) {
  const points = calcPoints(streak);

  // Оновити бали та рівень
  const result = await pool.query(
    'UPDATE users SET points = points + $1, level = $2, updated_at = NOW() WHERE id = $3 RETURNING points, level',
    [points, calcLevel((await pool.query('SELECT points FROM users WHERE id=$1', [userId])).rows[0].points + points), userId]
  );
  // Recalculate properly
  const updatedUser = await pool.query('SELECT points FROM users WHERE id=$1', [userId]);
  const newPoints = updatedUser.rows[0].points;
  const newLevel = calcLevel(newPoints);
  await pool.query('UPDATE users SET level = $1 WHERE id = $2', [newLevel, userId]);

  const newAchievements = await checkAndGrantAchievements(userId);

  return { points, newPoints, newLevel, newAchievements };
}

module.exports = { awardPoints, checkAndGrantAchievements, calcLevel, calcPoints };
