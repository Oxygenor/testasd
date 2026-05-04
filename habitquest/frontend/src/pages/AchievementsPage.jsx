import React, { useEffect, useState } from 'react';
import api from '../api/axios';

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/achievements').then(({ data }) => setAchievements(data.achievements))
      .finally(() => setLoading(false));
  }, []);

  const earned = achievements.filter(a => a.earned_at);
  const locked = achievements.filter(a => !a.earned_at);

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>⏳ Завантаження...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Досягнення</div>
        <div className="page-subtitle">Отримано {earned.length} з {achievements.length}</div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
          <span>Прогрес досягнень</span>
          <span style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
            {achievements.length ? Math.round((earned.length / achievements.length) * 100) : 0}%
          </span>
        </div>
        <div className="progress-bar" style={{ height: 8 }}>
          <div className="progress-fill" style={{ width: `${achievements.length ? (earned.length / achievements.length) * 100 : 0}%` }} />
        </div>
      </div>

      {earned.length > 0 && (
        <>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>🏆 Отримані</div>
          <div className="grid-3" style={{ marginBottom: 24 }}>
            {earned.map(a => (
              <div key={a.id} className="card achievement-card earned">
                <div className="achievement-icon">{a.icon}</div>
                <div className="achievement-name">{a.name}</div>
                <div className="achievement-desc">{a.description}</div>
                <div className="achievement-date">
                  {new Date(a.earned_at).toLocaleDateString('uk-UA')}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {locked.length > 0 && (
        <>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12, color: 'var(--text-muted)' }}>🔒 Заблоковані</div>
          <div className="grid-3">
            {locked.map(a => (
              <div key={a.id} className="card achievement-card locked">
                <div className="achievement-icon">{a.icon}</div>
                <div className="achievement-name">{a.name}</div>
                <div className="achievement-desc">{a.description}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
