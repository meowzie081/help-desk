// ============================================================
// constants.js — справочники подписей и Bootstrap-классов.
// Единая точка, где описаны статусы, приоритеты и роли.
// ============================================================

export const STATUS_LABELS = {
  open: 'Открыта',
  in_progress: 'В работе',
  resolved: 'Решена',
  closed: 'Закрыта',
  canceled: 'Отменена',
};

export const STATUS_BADGES = {
  open: 'text-bg-primary',
  in_progress: 'text-bg-warning',
  resolved: 'text-bg-success',
  closed: 'text-bg-secondary',
  canceled: 'text-bg-dark',
};

export const PRIORITY_LABELS = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
};

export const PRIORITY_BADGES = {
  high: 'text-bg-danger',
  medium: 'text-bg-warning',
  low: 'text-bg-secondary',
};

export const ROLE_LABELS = {
  user: 'Сотрудник',
  agent: 'IT-специалист',
  admin: 'Администратор',
};

export const ROLE_BADGES = {
  user: 'text-bg-secondary',
  agent: 'text-bg-primary',
  admin: 'text-bg-danger',
};

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

// Норма реакции IT-отдела на заявку (в минутах) — 4 часа
export const REACTION_SLA_MINUTES = 4 * 60;