// ============================================================
// db.js — подключение к SQLite и обертки для удобной работы.
// Пакет sqlite3 работает на коллбеках, поэтому оборачиваем
// методы в Promise, чтобы использовать async/await в роутах.
// ============================================================
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Файл базы данных хранится рядом с сервером
const DB_PATH = path.join(__dirname, 'database.sqlite');

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ Не удалось подключиться к БД:', err.message);
  } else {
    console.log('📦 Подключено к SQLite:', DB_PATH);
  }
});

// SELECT нескольких строк
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

// SELECT одной строки
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

// INSERT / UPDATE / DELETE.
// Важно: обычная стрелка не подходит — внутри function()
// доступны this.lastID (id новой записи) и this.changes.
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

module.exports = { db, all, get, run };