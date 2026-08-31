// ============================================================
// routes/comments.js — комментарии (чат по заявке).
// ============================================================
const router = require('express').Router();
const { get, run } = require('../db');
const { authenticate } = require('../middleware/auth');

// POST /api/comments — добавить комментарий к заявке
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { ticket_id, text } = req.body;

    if (!ticket_id || !text || !text.trim()) {
      return res.status(400).json({ error: 'Укажите заявку и текст комментария' });
    }

    // Проверяем, что заявка существует
    const ticket = await get('SELECT * FROM tickets WHERE id = ?', [ticket_id]);
    if (!ticket) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    // Сотрудник может писать только в своих заявках
    if (req.user.role === 'user' && ticket.creator_id !== req.user.id) {
      return res.status(403).json({ error: 'Нет доступа к этой заявке' });
    }

    const result = await run(
      'INSERT INTO comments (text, ticket_id, author_id) VALUES (?, ?, ?)',
      [text.trim(), ticket_id, req.user.id]
    );

    // Первый комментарий специалиста тоже считается реакцией IT-отдела
    if (req.user.role !== 'user' && !ticket.reacted_at) {
      await run("UPDATE tickets SET reacted_at = datetime('now') WHERE id = ?", [ticket_id]);
    }
    
    // Возвращаем готовый комментарий с именем автора —
    // клиент сразу добавит его в ленту без перезагрузки
    const comment = await get(
      `SELECT c.*, u.name AS author_name, u.role AS author_role
       FROM comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.id = ?`,
      [result.lastID]
    );

    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});

module.exports = router;