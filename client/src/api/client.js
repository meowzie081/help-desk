// ============================================================
// api/client.js — обертка над fetch для работы с бэкендом.
// Автоматически прикрепляет JWT из localStorage к каждому запросу
// и превращает ошибки HTTP в Error с текстом от сервера.
// ============================================================
const API_URL = import.meta.env.VITE_API_URL || '/api'; // '/api' уходит в прокси Vite

async function request(path, options = {}) {
  const token = localStorage.getItem('token');

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      // Если пользователь авторизован — добавляем заголовок с токеном
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // Пытаемся разобрать ответ как JSON
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Если токен стал недействительным — разлогиниваем пользователя
    if (response.status === 401 && token) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    throw new Error(data.error || `Ошибка запроса (${response.status})`);
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
};