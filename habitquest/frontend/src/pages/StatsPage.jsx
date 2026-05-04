import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../api/axios';

function Heatmap({ data }) {
  const map = {};
  data.forEach(d => { map[d.log_date] = parseInt(d.count); });

  const days = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().split('T')[0];
    days.push({ key, count: map[key] || 0 });
  }

  const getLevel = (count) => {
    if (count === 0) return 0;
    if (count <= 1) return 1;
    if (count <= 2) return 2;
    if (count <= 4) return 3;
    return 4;
  };

  return (
    <div>
      <div className="heatmap">
        {days.map(d => (
          <div key={d.key} className={`heatmap-cell level-${getLevel(d.count)}`}
            title={`${d.key}: ${d.count} виконань`} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
        <span>Менше</span>
        {[0,1,2,3,4].map(l => (
          <div key={l} className={`heatmap-cell level-${l}`} style={{ flexShrink: 0 }} />
        ))}
        <span>Більше</span>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
      <div style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ color: 'var(--accent-light)', fontWeight: 600 }}>{payload[0].value} виконань</div>
    </div>
  );
};

export default function StatsPage() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/stats').then(({ data }) => {
      setStats(data.stats);
      const chartData = data.activity.map(a => ({
        name: new Date(a.week).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' }),
        count: parseInt(a.count),
      }));
      setActivity(chartData);
      setHeatmap(data.heatmap);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>⏳ Завантаження...</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Статистика</div>
        <div className="page-subtitle">Ваш прогрес у цифрах</div>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'Рівень', value: stats.level, icon: '⭐' },
          { label: 'Балів', value: stats.points, icon: '💰' },
          { label: 'Найдовший стрік', value: `${stats.bestStreak}д`, icon: '🔥' },
          { label: '% виконання (30д)', value: `${stats.completionRate}%`, icon: '🎯' },
        ].map(s => (
          <div key={s.label} className="card stat-card">
            <div style={{ fontSize: 28, marginBottom: 4 }}>{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>📅 Активність за тижнями</div>
        {activity.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Немає даних за останні тижні</div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={activity} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card">
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>🗓️ Теплова карта активності (365 днів)</div>
        <Heatmap data={heatmap} />
      </div>
    </div>
  );
}
