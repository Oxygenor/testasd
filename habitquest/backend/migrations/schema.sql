-- ============================================================
-- HabitQuest — Міграція бази даних
-- Виконати: node migrations/run.js
-- ============================================================

-- Таблиця користувачів
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  avatar      VARCHAR(10) DEFAULT '🧑',
  points      INTEGER DEFAULT 0,
  level       INTEGER DEFAULT 1,
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);

-- Таблиця звичок
CREATE TABLE IF NOT EXISTS habits (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          VARCHAR(200) NOT NULL,
  description   TEXT,
  icon          VARCHAR(10) DEFAULT '⭐',
  color         VARCHAR(7) DEFAULT '#6366f1',
  frequency     VARCHAR(20) DEFAULT 'daily',
  target_days   INTEGER[] DEFAULT ARRAY[0,1,2,3,4,5,6],
  streak        INTEGER DEFAULT 0,
  best_streak   INTEGER DEFAULT 0,
  total_count   INTEGER DEFAULT 0,
  is_archived   BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

-- Таблиця журналу виконань
CREATE TABLE IF NOT EXISTS habit_logs (
  id          SERIAL PRIMARY KEY,
  habit_id    INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  completed   BOOLEAN DEFAULT TRUE,
  log_date    DATE NOT NULL,
  points_earned INTEGER DEFAULT 0,
  created_at  TIMESTAMP DEFAULT NOW(),
  UNIQUE(habit_id, log_date)
);

-- Таблиця досягнень (довідник)
CREATE TABLE IF NOT EXISTS achievements (
  id          SERIAL PRIMARY KEY,
  key         VARCHAR(50) UNIQUE NOT NULL,
  name        VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  icon        VARCHAR(10) NOT NULL,
  condition   JSONB NOT NULL
);

-- Таблиця отриманих досягнень
CREATE TABLE IF NOT EXISTS user_achievements (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id  INTEGER NOT NULL REFERENCES achievements(id),
  earned_at       TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

-- Таблиця refresh-токенів
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token       TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMP NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Індекси для продуктивності
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_id ON habit_logs(habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date ON habit_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements(user_id);

-- ============================================================
-- Початкові дані: каталог досягнень
-- ============================================================
INSERT INTO achievements (key, name, description, icon, condition) VALUES
  ('first_habit',    'Перший крок',       'Створіть першу звичку',                        '🌱', '{"type": "habits_created", "value": 1}'),
  ('first_done',     'Починаємо!',        'Виконайте звичку вперше',                      '✅', '{"type": "total_completions", "value": 1}'),
  ('streak_7',       'Тижневий воїн',     'Підтримуйте стрік 7 днів поспіль',             '🔥', '{"type": "streak", "value": 7}'),
  ('streak_30',      'Місячний марафон',  'Підтримуйте стрік 30 днів поспіль',            '💪', '{"type": "streak", "value": 30}'),
  ('streak_100',     'Легенда',           'Підтримуйте стрік 100 днів поспіль',           '👑', '{"type": "streak", "value": 100}'),
  ('done_10',        'Розігрів',          'Виконайте звички 10 разів',                    '⚡', '{"type": "total_completions", "value": 10}'),
  ('done_50',        'Напівсотня',        'Виконайте звички 50 разів',                    '🎯', '{"type": "total_completions", "value": 50}'),
  ('done_100',       'Сотня!',            'Виконайте звички 100 разів',                   '💯', '{"type": "total_completions", "value": 100}'),
  ('done_500',       'Машина звичок',     'Виконайте звички 500 разів',                   '🤖', '{"type": "total_completions", "value": 500}'),
  ('habits_5',       'Мультизадачність',  'Створіть 5 активних звичок одночасно',         '🎪', '{"type": "active_habits", "value": 5}'),
  ('level_5',        'Досвідчений',       'Досягніть 5-го рівня',                         '⭐', '{"type": "level", "value": 5}'),
  ('level_10',       'Майстер звичок',    'Досягніть 10-го рівня — максимум!',            '🏆', '{"type": "level", "value": 10}'),
  ('points_1000',    'Тисячник',          'Наберіть 1000 балів',                           '💰', '{"type": "points", "value": 1000}')
ON CONFLICT (key) DO NOTHING;
