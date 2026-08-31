// ============================================================
// middleware/auth.js — проверка JWT и ролей.
// Клиент присылает токен в заголовке: Authorization: Bearer <token>
// ============================================================
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

// Проверяет токен и кладет данные пользователя в req.user
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET); // { id, name, email, role }
    next();
  } catch {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }
}

// Допускает к маршруту только пользователей с указанными ролями.
// Пример: requireRole('admin')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };