// Форматирует дату SQLite вида "2024-05-20 14:30:00" в "20.05.2024, 14:30"
export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Приводит строку SQLite или Date к объекту Date
function toDate(value) {
  return value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
}

// Разница между датами в минутах
export function diffMinutes(from, to) {
  return Math.round((toDate(to) - toDate(from)) / 60000);
}

// Человекочитаемая длительность: "45 мин", "3 ч 15 мин", "1 д 4 ч"
export function formatDuration(minutes) {
  if (minutes == null || Number.isNaN(minutes)) return '—';
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h < 24) return m ? `${h} ч ${m} мин` : `${h} ч`;
  const d = Math.floor(h / 24);
  return `${d} д ${h % 24} ч`;
}