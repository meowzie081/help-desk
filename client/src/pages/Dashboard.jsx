// ============================================================
// pages/Dashboard.jsx — список заявок + полезные виджеты.
//
// Функции:
//  - приветственный баннер с датой и быстрой статистикой;
//  - поиск, чипы-фильтры статусов, сортировка по заголовкам;
//  - колонка «Реакция» (время ответа IT, зелёный/красный по SLA);
//  - виджеты (меняются по роли):
//      «Требуют реакции», «Мои в работе» / «Последние решённые» /
//      «Моё последнее», «По категориям» (кликабельный фильтр),
//      «Перед созданием заявки» (чек-лист для сотрудника);
//  - легенда обозначений.
// ============================================================
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import {
  STATUS_OPTIONS,
  STATUS_BADGES,
  PRIORITY_LABELS,
  PRIORITY_BADGES,
  REACTION_SLA_MINUTES,
} from '../constants';
import { formatDate, diffMinutes, formatDuration } from '../utils/format';

// Числовые веса приоритетов для сортировки
const PRIORITY_WEIGHT = { low: 0, medium: 1, high: 2 };

// Приветствие по времени суток
function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Доброе утро';
  if (h >= 12 && h < 18) return 'Добрый день';
  if (h >= 18 && h < 23) return 'Добрый вечер';
  return 'Доброй ночи';
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ field: 'created_at', dir: 'desc' });

  const isStaff = user.role === 'agent' || user.role === 'admin';

  useEffect(() => {
    api
      .get('/tickets')
      .then(setTickets)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // ---------- Производные данные для виджетов ----------

  // Быстрая статистика для баннера
  const quick = useMemo(() => {
    const now = new Date();
    let open = 0;
    let inProgress = 0;
    let overdue = 0;
    tickets.forEach((t) => {
      if (t.status === 'open') open += 1;
      if (t.status === 'in_progress') inProgress += 1;
      if (
        !t.reacted_at &&
        ['open', 'in_progress'].includes(t.status) &&
        diffMinutes(t.created_at, now) > REACTION_SLA_MINUTES
      ) {
        overdue += 1;
      }
    });
    return { open, inProgress, overdue };
  }, [tickets]);

  // Виджет «Требуют реакции»: старейшие заявки без ответа IT
  const needsReaction = useMemo(
    () =>
      tickets
        .filter((t) => !t.reacted_at && ['open', 'in_progress'].includes(t.status))
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .slice(0, 4),
    [tickets]
  );

  // Виджет агента: заявки, назначенные на меня и в работе
  const myWork = useMemo(
    () => tickets.filter((t) => t.assignee_id === user.id && t.status === 'in_progress'),
    [tickets, user.id]
  );

  // Виджет админа: последние решённые/закрытые заявки
  const recentResolved = useMemo(
    () =>
      tickets
        .filter((t) => ['resolved', 'closed'].includes(t.status))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 4),
    [tickets]
  );

  // Виджет сотрудника: мои последние заявки
  const recentMine = useMemo(
    () => [...tickets].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4),
    [tickets]
  );

  // Виджет «По категориям»: счётчики для диаграммы
  const categoryCounts = useMemo(() => {
    const map = {};
    tickets.forEach((t) => {
      const name = t.category_name || 'Без категории';
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [tickets]);

  // Счётчики по статусам для чипов
  const counts = useMemo(() => {
    const c = { all: tickets.length, open: 0, in_progress: 0, resolved: 0, closed: 0, canceled: 0 };
    tickets.forEach((t) => {
      if (c[t.status] !== undefined) c[t.status] += 1;
    });
    return c;
  }, [tickets]);

  // ---------- Фильтрация + сортировка таблицы ----------
  const visibleTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = tickets.filter((t) => {
      const byStatus = statusFilter === 'all' || t.status === statusFilter;
      const byCategory = categoryFilter === 'all' || t.category_name === categoryFilter;
      const bySearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.creator_name || '').toLowerCase().includes(q);
      return byStatus && byCategory && bySearch;
    });

    return [...filtered].sort((a, b) => {
      const cmp =
        sort.field === 'priority'
          ? PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]
          : a.created_at.localeCompare(b.created_at);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [tickets, statusFilter, categoryFilter, search, sort]);

  const hasActiveFilters = statusFilter !== 'all' || categoryFilter !== 'all' || search !== '';

  const resetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setSearch('');
  };

  // ---------- Вспомогательные элементы таблицы ----------

  const toggleSort = (field) => {
    setSort((prev) => ({
      field,
      dir: prev.field === field && prev.dir === 'desc' ? 'asc' : 'desc',
    }));
  };

  const sortHeader = (field, label) => (
    <th role="button" className="text-nowrap" onClick={() => toggleSort(field)}>
      {label}{' '}
      <i
        className={`bi ${
          sort.field === field
            ? sort.dir === 'asc'
              ? 'bi-caret-up-fill'
              : 'bi-caret-down-fill'
            : 'bi-arrow-down-up opacity-25'
        }`}
      />
    </th>
  );

  const reactionCell = (t) => {
    // У отменённых заявок время реакции не показывается
    if (t.status === 'canceled') {
      return <span className="text-muted">—</span>;
    }

    // Реакция была зафиксирована — показываем время (зелёное/красное по SLA)
    if (t.reacted_at) {
      const mins = diffMinutes(t.created_at, t.reacted_at);
      return (
        <span className={mins <= REACTION_SLA_MINUTES ? 'text-success' : 'text-danger'}>
          {formatDuration(mins)}
        </span>
      );
    }

    // Ожидание имеет смысл только для активных заявок
    if (['open', 'in_progress'].includes(t.status)) {
      const waiting = diffMinutes(t.created_at, new Date());
      return (
        <span className={waiting <= REACTION_SLA_MINUTES ? 'text-muted' : 'text-danger'}>
          ждёт {formatDuration(waiting)}
        </span>
      );
    }

    // Завершённые (resolved/closed) без зафиксированной реакции
    return <span className="text-muted">—</span>;
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  const today = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <>
      {/* ---------- Приветственный баннер ---------- */}
      <div className="card mb-4">
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h3 className="fw-bold mb-1">
              {getGreeting()}, {user.name.split(' ')[0]}! 👋
            </h3>
            <div className="text-muted small">
              Сегодня {today} · {isStaff ? 'все заявки офиса' : 'ваши заявки'}
            </div>
          </div>

          <div className="d-flex gap-4 text-center">
            <div>
              <div className="fs-4 fw-bold text-primary">{quick.open}</div>
              <div className="small text-muted">открытых</div>
            </div>
            <div>
              <div className="fs-4 fw-bold text-warning">{quick.inProgress}</div>
              <div className="small text-muted">в работе</div>
            </div>
            <div>
              <div className={`fs-4 fw-bold ${quick.overdue > 0 ? 'text-danger' : 'text-success'}`}>
                {quick.overdue}
              </div>
              <div className="small text-muted">просрочено реакций</div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Панель инструментов ---------- */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0 fw-bold">{isStaff ? 'Все заявки офиса' : 'Мои заявки'}</h2>

        <div className="d-flex gap-2 align-items-center flex-wrap">
          <div className="input-group" style={{ maxWidth: 260 }}>
            <span className="input-group-text bg-white">
              <i className="bi bi-search" />
            </span>
            <input
              className="form-control"
              placeholder="Поиск заявок..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {user.role === 'user' && (
            <Link to="/tickets/new" className="btn btn-primary">
              <i className="bi bi-plus-lg me-1" />
              Создать заявку
            </Link>
          )}
        </div>
      </div>

      {/* Чипы-фильтры статусов */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          className={`chip ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          Все · {counts.all}
        </button>
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s.value}
            className={`chip ${statusFilter === s.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(s.value)}
          >
            {s.label} · {counts[s.value]}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* ---------- Таблица заявок ---------- */}
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">№</th>
                <th>Тема</th>
                <th>Категория</th>
                {sortHeader('priority', 'Приоритет')}
                <th>Статус</th>
                <th>Реакция</th>
                {isStaff && <th>Автор</th>}
                <th>Исполнитель</th>
                {sortHeader('created_at', 'Создана')}
              </tr>
            </thead>
            <tbody>
              {visibleTickets.length === 0 ? (
                <tr>
                  <td colSpan={isStaff ? 9 : 8} className="text-center py-5">
                    <i className="bi bi-clipboard-x fs-1 text-secondary d-block mb-3" />
                    <div className="fw-semibold mb-1">Заявок не найдено</div>
                    <div className="text-muted small mb-3">
                      {hasActiveFilters
                        ? 'Попробуйте изменить фильтры или поисковый запрос'
                        : 'Создайте первую заявку — это займёт минуту'}
                    </div>
                    {hasActiveFilters ? (
                      <button className="btn btn-outline-secondary btn-sm" onClick={resetFilters}>
                        <i className="bi bi-arrow-counterclockwise me-1" />
                        Сбросить фильтры
                      </button>
                    ) : (
                      user.role === 'user' && (
                        <Link to="/tickets/new" className="btn btn-primary btn-sm">
                          <i className="bi bi-plus-lg me-1" />
                          Создать заявку
                        </Link>
                      )
                    )}
                  </td>
                </tr>
              ) : (
                visibleTickets.map((t) => (
                  <tr key={t.id} role="button" onClick={() => navigate(`/tickets/${t.id}`)}>
                    <td className="text-muted ps-4">{t.id}</td>
                    <td className="fw-semibold">{t.title}</td>
                    <td>{t.category_name}</td>
                    <td>
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td>
                      <StatusBadge status={t.status} />
                    </td>
                    <td>{reactionCell(t)}</td>
                    {isStaff && <td>{t.creator_name}</td>}
                    <td>{t.assignee_name || <span className="text-muted">—</span>}</td>
                    <td className="text-muted small">{formatDate(t.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------- Виджеты-помощники ---------- */}
      <div className="row g-3 mt-1">
        {/* 1. Для IT: заявки, ждущие реакции */}
        {isStaff && (
          <div className="col-lg-4">
            <div className="card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">
                    <i className="bi bi-alarm me-2" />
                    Требуют реакции
                  </h6>
                  <span className={`badge ${needsReaction.length ? 'text-bg-danger' : 'text-bg-success'}`}>
                    {needsReaction.length}
                  </span>
                </div>

                {needsReaction.length === 0 ? (
                  <div className="text-muted small">Все заявки обработаны 🎉</div>
                ) : (
                  <div className="list-group list-group-flush">
                    {needsReaction.map((t) => {
                      const waiting = diffMinutes(t.created_at, new Date());
                      return (
                        <button
                          key={t.id}
                          className="list-group-item list-group-item-action px-0"
                          onClick={() => navigate(`/tickets/${t.id}`)}
                        >
                          <div className="d-flex justify-content-between gap-2">
                            <span className="small text-truncate">{t.title}</span>
                            <span
                              className={`small text-nowrap ${
                                waiting > REACTION_SLA_MINUTES ? 'text-danger' : 'text-muted'
                              }`}
                            >
                              ждёт {formatDuration(waiting)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 1 (для сотрудника): мои последние заявки */}
        {user.role === 'user' && (
          <div className="col-lg-4">
            <div className="card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-clock-history me-2" />
                  Моё последнее
                </h6>
                {recentMine.length === 0 ? (
                  <div className="text-muted small">
                    У вас пока нет заявок — создайте первую кнопкой сверху.
                  </div>
                ) : (
                  <div className="list-group list-group-flush">
                    {recentMine.map((t) => (
                      <button
                        key={t.id}
                        className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center gap-2"
                        onClick={() => navigate(`/tickets/${t.id}`)}
                      >
                        <span className="small text-truncate">{t.title}</span>
                        <StatusBadge status={t.status} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. Для всех: распределение по категориям (кликабельный фильтр) */}
        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">
                  <i className="bi bi-diagram-3 me-2" />
                  По категориям
                </h6>
                {categoryFilter !== 'all' && (
                  <button
                    className="btn btn-sm btn-outline-secondary py-0"
                    onClick={() => setCategoryFilter('all')}
                  >
                    сброс
                  </button>
                )}
              </div>

              {categoryCounts.map(([name, count]) => {
                const percent = tickets.length ? Math.round((count / tickets.length) * 100) : 0;
                const active = categoryFilter === name;
                return (
                  <div
                    key={name}
                    role="button"
                    className="mb-2"
                    title={`Показать только «${name}»`}
                    onClick={() => setCategoryFilter(active ? 'all' : name)}
                  >
                    <div className="d-flex justify-content-between small">
                      <span className={active ? 'fw-bold text-primary' : ''}>{name}</span>
                      <span className="text-muted">{count}</span>
                    </div>
                    <div className="progress" style={{ height: 6 }}>
                      <div
                        className={`progress-bar ${active ? 'bg-primary' : 'bg-secondary opacity-50'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Для агента: мои заявки в работе */}
        {user.role === 'agent' && (
          <div className="col-lg-4">
            <div className="card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">
                    <i className="bi bi-wrench-adjustable me-2" />
                    Мои в работе
                  </h6>
                  <span className="badge text-bg-primary">{myWork.length}</span>
                </div>

                {myWork.length === 0 ? (
                  <div className="text-muted small">
                    Нет активных заявок. Возьмите заявку из списка «Требуют реакции».
                  </div>
                ) : (
                  <div className="list-group list-group-flush">
                    {myWork.map((t) => (
                      <button
                        key={t.id}
                        className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center gap-2"
                        onClick={() => navigate(`/tickets/${t.id}`)}
                      >
                        <span className="small text-truncate">{t.title}</span>
                        <PriorityBadge priority={t.priority} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. Для админа: последние решённые (с временем реакции) */}
        {user.role === 'admin' && (
          <div className="col-lg-4">
            <div className="card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-check2-all me-2" />
                  Последние решённые
                </h6>
                {recentResolved.length === 0 ? (
                  <div className="text-muted small">Решённых заявок пока нет.</div>
                ) : (
                  <div className="list-group list-group-flush">
                    {recentResolved.map((t) => (
                      <button
                        key={t.id}
                        className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center gap-2"
                        onClick={() => navigate(`/tickets/${t.id}`)}
                      >
                        <span className="small text-truncate">{t.title}</span>
                        <span className="small text-nowrap">
                          {t.reacted_at ? (
                            <span
                              className={
                                diffMinutes(t.created_at, t.reacted_at) <= REACTION_SLA_MINUTES
                                  ? 'text-success'
                                  : 'text-danger'
                              }
                            >
                              {formatDuration(diffMinutes(t.created_at, t.reacted_at))}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. Для сотрудника: чек-лист перед созданием заявки */}
        {user.role === 'user' && (
          <div className="col-lg-4">
            <div className="card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-lightbulb me-2" />
                  Перед созданием заявки
                </h6>
                <ul className="small mb-0">
                  <li className="mb-2">Перезагрузите компьютер — это решает половину проблем.</li>
                  <li className="mb-2">Проверьте кабели и питание оборудования.</li>
                  <li className="mb-2">Уточните у коллег — нет ли у них той же проблемы.</li>
                  <li>Запишите текст ошибки: это ускорит диагностику.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ---------- Легенда обозначений ---------- */}
      <div className="card mt-4">
        <div className="card-body">
          <h6 className="fw-bold mb-3">
            <i className="bi bi-info-circle me-2" />
            Обозначения
          </h6>
          <div className="row g-3">
            <div className="col-md-6">
              <div className="small text-muted mb-2">Статусы заявок</div>
              <div className="d-flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((s) => (
                  <span key={s.value} className={`badge ${STATUS_BADGES[s.value]}`}>
                    {s.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="col-md-6">
              <div className="small text-muted mb-2">Приоритеты</div>
              <div className="d-flex flex-wrap gap-2">
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <span key={value} className={`badge ${PRIORITY_BADGES[value]}`}>
                    {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="col-12">
              <div className="small text-muted">
                <i className="bi bi-stopwatch me-1" />
                Норма реакции IT-отдела — {formatDuration(REACTION_SLA_MINUTES)}.
                Зелёным отмечается реакция в срок, красным — просроченная.
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}