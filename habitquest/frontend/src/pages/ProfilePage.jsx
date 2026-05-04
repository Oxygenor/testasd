import React, { useState } from 'react';
import api from '../api/axios';
import { useAuthStore, calcLevel, nextLevelPoints, currentLevelPoints } from '../store/authStore';
import { useToast } from '../components/ui/Toast';

const AVATARS = ['🧑','👩','👨','🧑‍💻','👩‍💻','🧑‍🎤','🦸','🧙','🐱','🐶','🦊','🐸','🦁','🐯','🐼','🦄','🌟','🔥'];

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || '', avatar: user?.avatar || '🧑' });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  if (!user) return null;

  const lvl = calcLevel(user.points);
  const curFloor = currentLevelPoints(lvl);
  const nextCeil = nextLevelPoints(lvl);
  const progress = nextCeil > curFloor
    ? Math.round(((user.points - curFloor) / (nextCeil - curFloor)) * 100)
    : 100;
  const pointsLeft = nextCeil - user.points;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/auth/profile', form);
      updateUser(data.user);
      toast('Профіль оновлено!', 'success', '✅');
    } catch {
      toast('Помилка збереження', 'error', '❌');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-header">
        <div className="page-title">Профіль</div>
        <div className="page-subtitle">Ваш ігровий прогрес та налаштування</div>
      </div>

      {/* Level card */}
      <div className="card" style={{ marginBottom: 20, textAlign: 'center' }}>
        <div style={{ fontSize: 72, marginBottom: 8 }}>{user.avatar}</div>
        <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 2 }}>{user.name}</div>
        <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>{user.email}</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32, marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent-light)' }}>{lvl}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Рівень</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--yellow)' }}>{user.points}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Балів</div>
          </div>
        </div>
        <div style={{ textAlign: 'left', marginBottom: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
            <span style={{ color: 'var(--text-muted)' }}>Рівень {lvl}</span>
            <span style={{ color: 'var(--accent-light)' }}>{lvl < 10 ? `До рівня ${lvl+1}: ${pointsLeft} балів` : 'Максимальний рівень!'}</span>
          </div>
          <div className="progress-bar" style={{ height: 10 }}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Edit form */}
      <div className="card">
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>✏️ Редагувати профіль</div>
        <form onSubmit={save}>
          <div className="form-group">
            <label className="form-label">Ім'я</label>
            <input className="form-input" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="form-label">Аватар</label>
            <div className="icon-picker">
              {AVATARS.map(av => (
                <button type="button" key={av} className={`icon-btn${form.avatar === av ? ' selected' : ''}`}
                  onClick={() => setForm(f => ({ ...f, avatar: av }))}>
                  {av}
                </button>
              ))}
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? '⏳ Збереження...' : '💾 Зберегти'}
          </button>
        </form>
      </div>
    </div>
  );
}
