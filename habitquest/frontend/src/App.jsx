import React, { useEffect } from 'react';
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore, calcLevel, nextLevelPoints, currentLevelPoints } from './store/authStore';
import { ToastProvider } from './components/ui/Toast';
import LoginPage from './pages/LoginPage';
import HabitsPage from './pages/HabitsPage';
import StatsPage from './pages/StatsPage';
import AchievementsPage from './pages/AchievementsPage';
import ProfilePage from './pages/ProfilePage';

function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  if (!user) return null;

  const lvl = calcLevel(user.points);
  const curFloor = currentLevelPoints(lvl);
  const nextCeil = nextLevelPoints(lvl);
  const progress = nextCeil > curFloor
    ? Math.round(((user.points - curFloor) / (nextCeil - curFloor)) * 100)
    : 100;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="nav-logo">Habit<span>Quest</span></div>
      <nav className="nav-links">
        <NavLink to="/habits" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="icon">🏠</span> Мої звички
        </NavLink>
        <NavLink to="/stats" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="icon">📊</span> Статистика
        </NavLink>
        <NavLink to="/achievements" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="icon">🏆</span> Досягнення
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="icon">👤</span> Профіль
        </NavLink>
      </nav>
      <div className="sidebar-user">
        <div className="sidebar-user-info">
          <span className="sidebar-avatar">{user.avatar}</span>
          <div>
            <div className="sidebar-name">{user.name}</div>
            <div className="sidebar-level">Рівень {lvl} · {user.points} балів</div>
          </div>
        </div>
        <div className="progress-bar" style={{ height: 6, marginBottom: 10 }}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <button className="btn btn-ghost btn-sm btn-full" onClick={handleLogout}>
          🚪 Вийти
        </button>
      </div>
    </aside>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuthStore();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#7b83b0' }}>Завантаження...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { init } = useAuthStore();
  useEffect(() => { init(); }, []);

  return (
    <ToastProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={
          <ProtectedRoute>
            <div className="layout">
              <Sidebar />
              <main className="main-content">
                <Routes>
                  <Route path="/habits" element={<HabitsPage />} />
                  <Route path="/stats" element={<StatsPage />} />
                  <Route path="/achievements" element={<AchievementsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="*" element={<Navigate to="/habits" replace />} />
                </Routes>
              </main>
            </div>
          </ProtectedRoute>
        } />
      </Routes>
    </ToastProvider>
  );
}
