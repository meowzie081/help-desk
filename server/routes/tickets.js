// ============================================================
// routes/tickets.js — CRUD заявок.
// Роли:
//   user  — видит только свои заявки и создает новые;
//   agent — видит все заявки, назначает на себя, меняет статус;
//   admin — видит все заявки, может назначать на любого.
// ============================================================
const router = require('express').Router();
const { all, get, run } = require('../db');
const { authenticate } = require('../middleware/auth');

// Единый SQL-шаблон заявки с именами (категория, автор, исполнитель)
const TICKET_SELECT = `
  SELECT t.*,
         c.name AS category_name,
         creator.name AS creator_name,
         assignee.name AS assignee_name
  FROM tickets t
  LEFT JOIN categories c ON c.id = t.category_id
  LEFT JOIN users creator ON creator.id = t.creator_id
  LEFT JOIN users assignee ON assignee.id = t.assignee_id
`;

// GET /api/tickets — список заявок.
// Для сотрудника возвращаем только его заявки, для агента/админа — все.
router.get('/', authenticate, async (req, res, next) => {
  try {
    let sql = TICKET_SELECT;
    const params = [];

    if (req.user.role === 'user') {
      sql += ' WHERE t.creator_id = ?';
      params.push(req.user.id);
    }

    sql += ' ORDER BY t.created_at DESC, t.id DESC';
    const tickets = await all(sql, params);
    res.json(tickets);
  } catch (err) {
    next(err);
  }
});

// GET /api/tickets/:id — одна заявка + ее комментарии
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const ticket = await get(`${TICKET_SELECT} WHERE t.id = ?`, [req.params.id]);
    if (!ticket) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    // Сотрудник может просматривать только свои заявки
    if (req.user.role === 'user' && ticket.creator_id !== req.user.id) {
      return res.status(403).json({ error: 'Нет доступа к этой заявке' });
    }

    const comments = await all(
      `SELECT c.*, u.name AS author_name, u.role AS author_role
       FROM comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.ticket_id = ?
       ORDER BY c.created_at ASC, c.id ASC`,
      [req.params.id]
    );

    res.json({ ...ticket, comments });
  } catch (err) {
    next(err);
  }
});

// POST /api/tickets — создание заявки (любой авторизованный пользователь)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { title, description, category_id, priority } = req.body;

    if (!title || !description || !category_id) {
      return res.status(400).json({ error: 'Заполните тему, описание и категорию заявки' });
    }

    // Защита от некорректного приоритета
    const allowedPriorities = ['low', 'medium', 'high'];
    const safePriority = allowedPriorities.includes(priority) ? priority : 'medium';

    const result = await run(
      `INSERT INTO tickets (title, description, priority, category_id, creator_id)
       VALUES (?, ?, ?, ?, ?)`,
      [title.trim(), description.trim(), safePriority, category_id, req.user.id]
    );

    res.status(201).json({ id: result.lastID, message: 'Заявка создана' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/tickets/:id — смена статуса и/или исполнителя.
// agent/admin: любые статусы и назначение (агент — только на себя).
// user: может ТОЛЬКО отменить СВОЮ заявку, пока она open или in_progress.
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const ticket = await get('SELECT * FROM tickets WHERE id = ?', [req.params.id]);
    if (!ticket) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    const { status, assignee_id } = req.body;
    const updates = [];
    const params = [];
    const allowedStatuses = ['open', 'in_progress', 'resolved', 'closed', 'canceled'];

    // --- Смена статуса ---
    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: 'Недопустимый статус' });
      }

      if (req.user.role === 'user') {
        // Сотруднику разрешена только отмена своей незавершённой заявки
        const canCancel =
          status === 'canceled' &&
          ticket.creator_id === req.user.id &&
          ['open', 'in_progress'].includes(ticket.status);
        if (!canCancel) {
          return res.status(403).json({
            error: 'Вы можете только отменить свою заявку, пока она не решена',
          });
        }
      }

      updates.push('status = ?');
      params.push(status);
    } else if (req.user.role === 'user') {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }

    // --- Назначение исполнителя (только agent/admin) ---
    if (assignee_id !== undefined) {
      if (req.user.role === 'user') {
        return res.status(403).json({ error: 'Недостаточно прав' });
      }
      if (req.user.role === 'agent' && assignee_id !== req.user.id) {
        return res.status(403).json({ error: 'Агент может назначить заявку только на себя' });
      }
      updates.push('assignee_id = ?');
      params.push(assignee_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Нет данных для обновления' });
    }

    params.push(req.params.id);
    await run(`UPDATE tickets SET ${updates.join(', ')} WHERE id = ?`, params);

    // Первое действие IT-специалиста по заявке фиксирует момент реакции
    if (req.user.role !== 'user' && !ticket.reacted_at) {
      await run("UPDATE tickets SET reacted_at = datetime('now') WHERE id = ?", [req.params.id]);
    }

    const updated = await get(`${TICKET_SELECT} WHERE t.id = ?`, [req.params.id]);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;