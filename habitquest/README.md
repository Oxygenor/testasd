# 🎮 HabitQuest — Веб-застосунок трекінгу звичок з гейміфікацією

Дипломний проєкт. Спеціальність 121 «Інженерія програмного забезпечення», НАУ.

**Стек:** React 18 + Vite · Node.js + Express · PostgreSQL · JWT · Zustand · Recharts

---

## 🗂️ Структура проєкту

```
habitquest/
├── backend/                    # Node.js + Express API
│   ├── src/
│   │   ├── config/db.js        # Підключення PostgreSQL (local + Railway)
│   │   ├── middleware/auth.js  # JWT-захист маршрутів
│   │   ├── routes/index.js     # Всі API-маршрути
│   │   ├── controllers/        # auth, habits, stats
│   │   ├── services/           # Сервіс гейміфікації
│   │   └── index.js            # Express сервер
│   ├── migrations/
│   │   ├── schema.sql          # Схема БД + 13 досягнень
│   │   └── run.js              # Запуск міграцій
│   ├── .env.example
│   ├── railway.json            # Конфіг для Railway
│   └── package.json
└── frontend/                   # React + Vite SPA
    ├── src/
    │   ├── api/axios.js        # HTTP клієнт (local + Vercel)
    │   ├── store/authStore.js  # Zustand стан + JWT
    │   ├── pages/              # Login, Habits, Stats, Achievements, Profile
    │   └── components/         # Toast, UI
    ├── vercel.json             # SPA routing для Vercel
    ├── .env.example
    └── package.json
```

---

## 🖥️ Локальний запуск

### Передумови
- Node.js v18+
- PostgreSQL v14+

### 1. Створи базу даних
```sql
-- у psql або pgAdmin:
CREATE DATABASE habitquest;
```

### 2. Бекенд
```bash
cd backend
npm install
cp .env.example .env
# Відкрий .env та встав свій пароль до PostgreSQL у DB_PASSWORD
npm run migrate     # Створення таблиць + початкові дані
npm run dev         # http://localhost:5000
```

### 3. Фронтенд (новий термінал)
```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```

Відкрий **http://localhost:5173** — все готово! 🎉

---

## ☁️ Деплой на Railway + Vercel (безкоштовно)

### Крок 1 — Підготовка репозиторію GitHub

```bash
git init
git add .
git commit -m "initial commit"
# Створи репозиторій на github.com та push
git remote add origin https://github.com/YOUR_USERNAME/habitquest.git
git push -u origin main
```

### Крок 2 — Деплой бекенду на Railway

1. Зайди на **[railway.app](https://railway.app)** → New Project
2. Обери **Deploy from GitHub repo** → обери свій репозиторій
3. Railway запропонує вибрати папку → обери **`backend`**
4. Додай **PostgreSQL plugin**: натисни `+ New` → `Database` → `PostgreSQL`
5. Railway автоматично додасть `DATABASE_URL` до змінних середовища
6. Додай вручну ці **Environment Variables** (Settings → Variables):

```
NODE_ENV=production
JWT_SECRET=<згенеруй_випадковий_рядок_64_символи>
JWT_REFRESH_SECRET=<ще_один_випадковий_рядок>
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d
CLIENT_URL=https://your-app.vercel.app  ← заповниш після Vercel
```

7. Запусти міграції через Railway Shell:
```bash
npm run migrate
```

8. Скопіюй свій **Railway URL** (Settings → Domains), наприклад:
   `https://habitquest-backend.railway.app`

### Крок 3 — Деплой фронтенду на Vercel

1. Зайди на **[vercel.com](https://vercel.com)** → New Project
2. Імпортуй репозиторій з GitHub
3. **Root Directory** → встав `frontend`
4. **Framework Preset** → Vite (автовизначиться)
5. Додай **Environment Variable**:
```
VITE_API_URL=https://habitquest-backend.railway.app
```
6. Натисни **Deploy**

### Крок 4 — Оновити CORS на Railway

Поверніться на Railway та оновіть змінну:
```
CLIENT_URL=https://your-app.vercel.app   ← вкажи свій реальний Vercel URL
```
Натисни **Redeploy**.

### ✅ Готово!

Твій застосунок доступний за посиланням Vercel 🚀

---

## 📡 API Endpoints

| Метод  | URL                       | Опис                          |
|--------|---------------------------|-------------------------------|
| POST   | /api/auth/register        | Реєстрація                    |
| POST   | /api/auth/login           | Авторизація                   |
| POST   | /api/auth/refresh         | Оновлення JWT токенів         |
| POST   | /api/auth/logout          | Вихід                         |
| GET    | /api/auth/me              | Поточний користувач           |
| PATCH  | /api/auth/profile         | Оновлення профілю             |
| GET    | /api/habits               | Список звичок (з today-статусом) |
| POST   | /api/habits               | Створити звичку               |
| PATCH  | /api/habits/:id           | Редагувати звичку             |
| DELETE | /api/habits/:id           | Архівувати звичку             |
| POST   | /api/habits/:id/complete  | Відмітити виконання / скасувати |
| GET    | /api/habits/:id/stats     | Статистика звички (heatmap)   |
| GET    | /api/stats                | Загальна статистика           |
| GET    | /api/achievements         | Всі досягнення + статус       |

---

## 🎮 Система гейміфікації

| Стрік | Множник балів |
|-------|--------------|
| 1–6 днів | ×1.0 (10 балів) |
| 7–13 днів | ×1.5 (15 балів) |
| 14–29 днів | ×2.0 (20 балів) |
| 30+ днів | ×3.0 (30 балів) |

**Рівні (10 рівнів):** 0 → 100 → 250 → 500 → 900 → 1500 → 2500 → 4000 → 6000 → 9000 → 13000 балів

**Досягнення (13 бейджів):** перший крок, стріки 7/30/100 днів, 10/50/100/500 виконань, рівні 5/10, 1000 балів, 5 звичок одночасно та ін.

---

## 🗄️ Структура бази даних

| Таблиця | Призначення |
|---------|-------------|
| `users` | Користувачі: ім'я, email, пароль (bcrypt), бали, рівень |
| `habits` | Звички: назва, іконка, колір, стрік, частота |
| `habit_logs` | Журнал виконань: дата, бали, UNIQUE(habit_id, date) |
| `achievements` | Каталог досягнень з умовами (JSONB) |
| `user_achievements` | Отримані досягнення з датою |
| `refresh_tokens` | JWT refresh токени з терміном дії |
