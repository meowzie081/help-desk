// ============================================================
// context/AuthContext.jsx — глобальное состояние авторизации.
// Хранит текущего пользователя и методы login/logout.
// ============================================================
import { createContext, useContext, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // При перезагрузке страницы восстанавливаем пользователя из localStorage
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });

  // Вход: отправляем email/пароль, сохраняем токен и данные пользователя
  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  // Выход: чистим localStorage и сбрасываем состояние
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Хук для удобного использования в компонентах
export function useAuth() {
  return useContext(AuthContext);
}