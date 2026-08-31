// ============================================================
// add-user.js — добавление пользователя из командной строки.
//
// Использование:
//   node add-user.js <имя> <email> <пароль> [роль] [отдел]
//
// Пример:
//   node add-user.js "Пётр Сидоров" petr@company.ru 123456 user Бухгалтерия
// ============================================================
const bcrypt = require('bcryptjs');
const { db, run, get } = require('./db');

async function main() {
  // Читаем аргументы командной строки (роль и отдел — необязательные)
  const [name, email, password, role = 'user', department = ''] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.log('Использование: node add-user.js <имя> <email> <пароль> [роль] [отдел]');
    console.log('Роли: user | agent | admin');
    db.close();
    return;
  }

  // Защита от некорректной роли (иначе упадёт CHECK-ограничение в БД)
  const allowedRoles = ['user', 'agent', 'admin'];
  const safeRole = allowedRoles.includes(role) ? role : 'user';

  // Проверяем, что email ещё не занят
  const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    console.error('❌ Пользователь с таким email уже существует');
    db.close();
    return;
  }

  // Хешируем пароль и вставляем пользователя
  const hash = await bcrypt.hash(password, 10);
  const result = await run(
    'INSERT INTO users (name, email, password, role, department) VALUES (?, ?, ?, ?, ?)',
    [name, email, hash, safeRole, department]
  );

  console.log(`✅ Добавлен пользователь id=${result.lastID}: ${name} <${email}>, роль: ${safeRole}`);
  db.close();
}

main().catch((err) => {
  console.error('❌ Ошибка:', err.message);
  db.close();
});