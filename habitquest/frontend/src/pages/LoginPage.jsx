import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuthStore();
  const navigate = useNavigate();
  const toast = useToast();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        toast('Ласкаво просимо!', 'success', '👋');
      } else {
        await register(form.name, form.email, form.password);
        toast('Обліковий запис створено!', 'success', '🎉');
      }
      navigate('/habits');
    } catch (err) {
      toast(err.response?.data?.message || 'Помилка авторизації', 'error', '❌');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-logo">Habit<span>Quest</span></div>
        <div className="auth-subtitle">
          {mode === 'login' ? 'Увійдіть, щоб продовжити' : 'Створіть обліковий запис'}
        </div>
        <form onSubmit={submit}>
          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">Ім'я</label>
              <input className="form-input" placeholder="Ваше ім'я" value={form.name}
                onChange={e => set('name', e.target.value)} required />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="email@example.com"
              value={form.email} onChange={e => set('email', e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Пароль</label>
            <input className="form-input" type="password" placeholder="••••••••"
              value={form.password} onChange={e => set('password', e.target.value)} required minLength={6} />
          </div>
          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? '⏳ Завантаження...' : mode === 'login' ? '🚀 Увійти' : '✨ Зареєструватись'}
          </button>
        </form>
        <div className="auth-switch">
          {mode === 'login' ? (
            <>Немає акаунта? <button onClick={() => setMode('register')}>Зареєструватись</button></>
          ) : (
            <>Вже є акаунт? <button onClick={() => setMode('login')}>Увійти</button></>
          )}
        </div>
      </div>
    </div>
  );
}
