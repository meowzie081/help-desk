// ============================================================
// routes/admin.js — маршруты администратора:
// статистика (включая среднее время реакции IT),
// список пользователей и создание пользователей.
// ============================================================
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { all, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// GET /api/admin/stats — сводная статистика по заявкам
router.get('/stats', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    // Количество заявок по каждому статусу
    const rows = await all('SELECT status, COUNT(*) AS count FROM tickets GROUP BY status');

    // Собираем удобный объект: { total, open, in_progress, resolved, closed, canceled }
    const stats = { total: 0, open: 0, in_progress: 0, resolved: 0, closed: 0, canceled: 0 };
    rows.forEach((row) => {
      stats[row.status] = row.count;
      stats.total += row.count;
    });

    // ---- Среднее время реакции IT-отдела (в минутах) ----
    // Берём только заявки, по которым зафиксирована реакция
    const reacted = await all(
      'SELECT created_at, reacted_at FROM tickets WHERE reacted_at IS NOT NULL'
    );

    let avgReactionMinutes = null;
    if (reacted.length > 0) {
      const totalMinutes = reacted.reduce((sum, r) => {
        const created = new Date(r.created_at.replace(' ', 'T'));
        const reactedAt = new Date(r.reacted_at.replace(' ', 'T'));
        return sum + (reactedAt - created) / 60000; // миллисекунды -> минуты
      }, 0);
      avgReactionMinutes = Math.round(totalMinutes / reacted.length);
    }

    res.json({
      ...stats,
      reacted_count: reacted.length,        // сколько заявок с реакцией
      avg_reaction_minutes: avgReactionMinutes, // среднее время реакции (или null)
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users — список пользователей (без паролей!)
router.get('/users', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const users = await all('SELECT id, name, email, role, department FROM users ORDER BY id');
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/users — создать пользователя (только администратор)
router.post('/users', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, email, password, role = 'user', department = '' } = req.body;

    // Валидация
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Заполните имя, email и пароль' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
    }

    const allowedRoles = ['user', 'agent', 'admin'];
    const safeRole = allowedRoles.includes(role) ? role : 'user';

    // Проверка уникальности email
    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
    }

    // Хешируем пароль и создаём пользователя
    const hash = await bcrypt.hash(password, 10);
    const result = await run(
      'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hash, safeRole, department.trim()]
    );

    res.status(201).json({ id: result.lastID, message: 'Пользователь создан' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;