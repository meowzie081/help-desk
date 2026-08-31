// ============================================================
// routes/auth.js — авторизация: логин и генерация JWT.
// ============================================================
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { get } = require('../db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { authenticate } = require('../middleware/auth');

// POST /api/auth/login — вход в систему
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Базовая валидация
    if (!email || !password) {
      return res.status(400).json({ error: 'Укажите email и пароль' });
    }

    // 2. Ищем пользователя по email
    const user = await get('SELECT * FROM users WHERE email = ?', [email]);

    // Сообщения намеренно одинаковые — не раскрываем, что именно неверно
    if (!user) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    // 3. Сравниваем пароль с хешем в БД
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    // 4. Формируем JWT. В токен кладем только нужные данные.
    const payload = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ token, user: payload });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — данные текущего пользователя по токену
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;