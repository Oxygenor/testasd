import { create } from 'zustand';
import api from '../api/axios';

const LEVELS = [0, 100, 250, 500, 900, 1500, 2500, 4000, 6000, 9000, 13000];
export function calcLevel(points) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (points >= LEVELS[i]) return i + 1;
  }
  return 1;
}
export function nextLevelPoints(level) {
  return LEVELS[level] || LEVELS[LEVELS.length - 1];
}
export function currentLevelPoints(level) {
  return LEVELS[level - 1] || 0;
}

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: true,

  init: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) { set({ loading: false }); return; }
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    set({ user: data.user });
    return data;
  },

  register: async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    set({ user: data.user });
    return data;
  },

  logout: async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    await api.post('/auth/logout', { refreshToken }).catch(() => {});
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ user: null });
  },

  updateUser: (userData) => set({ user: userData }),

  updatePoints: (newPoints, newLevel) => set((s) => ({
    user: s.user ? { ...s.user, points: newPoints, level: newLevel } : s.user
  })),
}));
