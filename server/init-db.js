// ============================================================
// init-db.js — скрипт инициализации базы данных.
// Запускается ОДИН РАЗ командой:  npm run init-db
//
// 1) Создает файл database.sqlite и таблицы (если их нет).
// 2) Заполняет базу демонстрационными данными (seed),
//    чтобы проект можно было сразу показывать комиссии.
// ============================================================
const bcrypt = require('bcryptjs');
const { db, run, get, all } = require('./db');

// ---------- 1. Создание таблиц ----------
async function createTables() {
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL, -- здесь хранится хеш пароля (bcrypt)
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'agent', 'admin')),
      department TEXT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'in_progress', 'resolved', 'closed', 'canceled')),
      priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high')),
      category_id INTEGER REFERENCES categories(id),
      creator_id INTEGER NOT NULL REFERENCES users(id),
      assignee_id INTEGER REFERENCES users(id), -- исполнитель (может быть NULL),
      reacted_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Миграция: если БД создана раньше — добавляем колонку reacted_at
  const columns = await all('PRAGMA table_info(tickets)');
  if (!columns.some((c) => c.name === 'reacted_at')) {
    await run('ALTER TABLE tickets ADD COLUMN reacted_at TEXT');
    console.log('✅ Миграция: таблице tickets добавлена колонка reacted_at');
  }

    console.log('✅ Таблицы созданы (или уже существовали).');
}

// ---------- 2. Заполнение демо-данными ----------
async function seed() {
  const { count } = await get('SELECT COUNT(*) AS count FROM users');
  if (count > 0) {
    console.log('ℹ️  База уже содержит данные — пропускаем заполнение.');
    return;
  }

  // --- Пользователи. Пароль у всех одинаковый: 123456 ---
  const passwordHash = await bcrypt.hash('123456', 10);

  const employee = await run(
    'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
    ['Иван Петров', 'user@company.ru', passwordHash, 'user', 'Бухгалтерия']
  );
  const agent = await run(
    'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
    ['Мария Смирнова', 'agent@company.ru', passwordHash, 'agent', 'IT-отдел']
  );
  const admin = await run(
    'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
    ['Алексей Козлов', 'admin@company.ru', passwordHash, 'admin', 'IT-отдел']
  );

  // --- Категории заявок ---
  const hardware = await run('INSERT INTO categories (name) VALUES (?)', ['Оборудование']);
  const access = await run('INSERT INTO categories (name) VALUES (?)', ['Доступы']);
  const software = await run('INSERT INTO categories (name) VALUES (?)', ['ПО']);

  // --- Заявки (created_at и reacted_at сдвигаем для наглядности) ---
  const ticketSql = `
    INSERT INTO tickets
      (title, description, status, priority, category_id, creator_id, assignee_id, created_at, reacted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `;

  const t1 = await run(ticketSql, [
    'Не работает принтер на 3 этаже',
    'Принтер HP LaserJet 1020 не печатает, горит красный индикатор. Перезагрузка не помогает.',
    'open', 'high', hardware.lastID, employee.lastID, null, '-2 hours', null,
  ]);

  const t2 = await run(ticketSql, [
    'Запрос доступа к 1С:Бухгалтерия',
    'Новому сотруднику отдела нужен доступ к базе 1С с правами на редактирование.',
    'in_progress', 'medium', access.lastID, employee.lastID, agent.lastID, '-1 day', '-23 hours',
  ]);

  const t3 = await run(ticketSql, [
    'Установить Adobe Acrobat Reader',
    'Не открывается PDF-файл с договором. Нужно установить программу для чтения PDF.',
    'resolved', 'low', software.lastID, employee.lastID, agent.lastID, '-3 days', '-68 hours',
  ]);

  const t4 = await run(ticketSql, [
    'Не открывается корпоративная почта в Outlook',
    'Outlook выдает ошибку подключения к серверу. Почта не отправляется и не принимается.',
    'open', 'high', software.lastID, employee.lastID, null, '-30 minutes', null,
  ]);

  const t5 = await run(ticketSql, [
    'Заменить клавиатуру в кабинете 205',
    'Западают несколько клавиш, работать неудобно. Прошу заменить.',
    'closed', 'low', hardware.lastID, employee.lastID, agent.lastID, '-7 days', '-6 days',
  ]);

  // --- Комментарии (чат по заявкам) ---
  const commentSql = `
    INSERT INTO comments (text, ticket_id, author_id, created_at)
    VALUES (?, ?, ?, datetime('now', ?))
  `;

  await run(commentSql, [
    'Добрый день! Заявка принята в работу. Доступ будет выдан в течение дня.',
    t2.lastID, agent.lastID, '-20 hours',
  ]);
  await run(commentSql, ['Спасибо, буду ждать!', t2.lastID, employee.lastID, '-19 hours']);
  await run(commentSql, [
    'Программа установлена на ваш компьютер. Проверьте, пожалуйста, все ли открывается.',
    t3.lastID, agent.lastID, '-2 days',
  ]);
  await run(commentSql, [
    'Дополнение: на принтере горит красный индикатор и слышен треск.',
    t1.lastID, employee.lastID, '-1 hour',
  ]);

  console.log('✅ Демо-данные добавлены (3 пользователя, 3 категории, 5 заявок, 4 комментария).');
}

// ---------- Запуск скрипта ----------
async function main() {
  try {
    await createTables();
    await seed();
    console.log('--------------------------------------------------');
    console.log('Демо-аккаунты (пароль у всех: 123456):');
    console.log('  user@company.ru   — сотрудник');
    console.log('  agent@company.ru  — IT-специалист');
    console.log('  admin@company.ru  — администратор');
    console.log('--------------------------------------------------');
  } catch (err) {
    console.error('❌ Ошибка инициализации БД:', err.message);
    process.exitCode = 1;
  } finally {
    db.close(); // обязательно закрываем соединение с файлом SQLite
  }
}

main();