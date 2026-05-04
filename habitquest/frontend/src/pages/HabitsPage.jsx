import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';

const ICONS = ['⭐','🏃','📚','💪','🧘','🥗','💧','😴','🎸','✍️','🧹','💊','🌿','🎯','🦷','☕','🚴','🗣️'];
const COLORS = ['#6366f1','#22c55e','#f59e0b','#ef4444','#ec4899','#14b8a6','#f97316','#8b5cf6','#06b6d4'];

function HabitModal({ habit, onClose, onSave }) {
  const [form, setForm] = useState(habit || { name: '', description: '', icon: '⭐', color: '#6366f1' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = (e) => { e.preventDefault(); onSave(form); };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{habit ? 'Редагувати звичку' : 'Нова звичка'}</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Назва</label>
            <input className="form-input" placeholder="Наприклад: Ранкова пробіжка"
              value={form.name} onChange={e => set('name', e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Опис (необов'язково)</label>
            <input className="form-input" placeholder="Короткий опис"
              value={form.description || ''} onChange={e => set('description', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Іконка</label>
            <div className="icon-picker">
              {ICONS.map(ic => (
                <button type="button" key={ic} className={`icon-btn${form.icon === ic ? ' selected' : ''}`}
                  onClick={() => set('icon', ic)}>{ic}</button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Колір</label>
            <div className="color-picker">
              {COLORS.map(c => (
                <div key={c} className={`color-dot${form.color === c ? ' selected' : ''}`}
                  style={{ background: c }} onClick={() => set('color', c)} />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-ghost btn-full" onClick={onClose}>Скасувати</button>
            <button type="submit" className="btn btn-primary btn-full">
              {habit ? '💾 Зберегти' : '✨ Створити'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function HabitsPage() {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editHabit, setEditHabit] = useState(null);
  const { updatePoints } = useAuthStore();
  const toast = useToast();

  const fetchHabits = useCallback(async () => {
    try {
      const { data } = await api.get('/habits');
      setHabits(data.habits);
    } catch {
      toast('Помилка завантаження звичок', 'error', '❌');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHabits(); }, []);

  const saveHabit = async (form) => {
    try {
      if (editHabit) {
        await api.patch(`/habits/${editHabit.id}`, form);
        toast('Звичку оновлено!', 'success', '✅');
      } else {
        await api.post('/habits', form);
        toast('Звичку створено!', 'success', '🌱');
      }
      setShowModal(false);
      setEditHabit(null);
      fetchHabits();
    } catch { toast('Помилка збереження', 'error', '❌'); }
  };

  const deleteHabit = async (id) => {
    if (!confirm('Архівувати звичку?')) return;
    try {
      await api.delete(`/habits/${id}`);
      setHabits(h => h.filter(x => x.id !== id));
      toast('Звичку архівовано', 'info', '📦');
    } catch { toast('Помилка', 'error', '❌'); }
  };

  const complete = async (habit) => {
    try {
      const { data } = await api.post(`/habits/${habit.id}/complete`);
      setHabits(h => h.map(x => x.id === habit.id ? { ...data.habit, done_today: data.done } : x));
      if (data.done && data.gamification) {
        const { points, newPoints, newLevel, newAchievements } = data.gamification;
        updatePoints(newPoints, newLevel);
        toast(`+${points} балів! Стрік: ${data.habit.streak} 🔥`, 'success', data.habit.icon);
        if (newAchievements?.length) {
          newAchievements.forEach(a => toast(`Досягнення: ${a.name}!`, 'info', a.icon));
        }
      } else if (!data.done) {
        toast('Виконання скасовано', 'info', '↩️');
      }
    } catch { toast('Помилка', 'error', '❌'); }
  };

  const today = new Date().toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
  const doneCount = habits.filter(h => h.done_today).length;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="page-title">Мої звички</div>
          <div className="page-subtitle">{today} · Виконано {doneCount}/{habits.length}</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditHabit(null); setShowModal(true); }}>
          + Нова звичка
        </button>
      </div>

      {/* Progress */}
      {habits.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
            <span>Прогрес за сьогодні</span>
            <span style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
              {Math.round((doneCount / habits.length) * 100)}%
            </span>
          </div>
          <div className="progress-bar" style={{ height: 10 }}>
            <div className="progress-fill" style={{ width: `${(doneCount / habits.length) * 100}%` }} />
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>⏳ Завантаження...</div>
      ) : habits.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🌱</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Немає звичок</div>
          <div style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Створіть першу звичку, щоб розпочати</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Створити звичку</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {habits.map(habit => (
            <div key={habit.id} className={`habit-card${habit.done_today ? ' done' : ''}`}>
              <div className="habit-icon" style={{ background: habit.color + '22' }}>
                {habit.icon}
              </div>
              <div className="habit-info">
                <div className="habit-name">{habit.name}</div>
                <div className="habit-meta">
                  <span className="habit-streak">🔥 {habit.streak}</span>
                  <span>Всього: {habit.total_count}</span>
                  {habit.description && <span style={{ color: 'var(--text-muted)' }}>{habit.description}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => { setEditHabit(habit); setShowModal(true); }}>✏️</button>
                <button className="btn btn-danger btn-sm" onClick={() => deleteHabit(habit.id)}>🗑️</button>
                <button className={`complete-btn${habit.done_today ? ' done' : ''}`} onClick={() => complete(habit)}>
                  {habit.done_today ? '✅' : '○'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <HabitModal
          habit={editHabit}
          onClose={() => { setShowModal(false); setEditHabit(null); }}
          onSave={saveHabit}
        />
      )}
    </div>
  );
}
