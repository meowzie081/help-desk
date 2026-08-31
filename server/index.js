// ============================================================
// index.js — точка входа сервера Help Desk.
// Express + CORS + подключение всех API-маршрутов.
// ============================================================
const express = require('express');
const cors = require('cors');
const { PORT } = require('./config');

const authRoutes = require('./routes/auth');
const ticketRoutes = require('./routes/tickets');
const commentRoutes = require('./routes/comments');
const categoryRoutes = require('./routes/categories');
const adminRoutes = require('./routes/admin');

const app = express();

// --- Middleware ---
app.use(cors());          // разрешаем запросы с клиента (он на другом порту)
app.use(express.json());  // парсим JSON-тело запросов в req.body

// Служебный маршрут для проверки, что сервер запущен
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// --- API-маршруты ---
app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/admin', adminRoutes);

// Если ни один маршрут не подошел
app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

// Централизованный обработчик ошибок: сюда попадают все next(err)
app.use((err, req, res, next) => {
  console.error(' Ошибка сервера:', err.message);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
  console.log(` Сервер Help Desk запущен: http://localhost:${PORT}`);
});