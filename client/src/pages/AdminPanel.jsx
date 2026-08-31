// ============================================================
// pages/AdminPanel.jsx — админ-панель (только для роли admin).
//
// Возможности:
//  - карточки статистики: всего / открытых / в работе / решено
//    + среднее время реакции IT-отдела;
//  - таблица всех пользователей системы;
//  - создание пользователей (сотрудников, агентов, админов)
//    прямо из интерфейса через POST /api/admin/users.
// ============================================================
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { ROLE_LABELS, ROLE_BADGES } from '../constants';
import { formatDuration } from '../utils/format';

// Пустая форма создания пользователя
const EMPTY_FORM = { name: '', email: '', password: '', role: 'user', department: '' };

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  // Состояние формы создания пользователя
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(false);

  // Загружает статистику и пользователей параллельно.
  // Вызывается при монтировании и после создания пользователя.
  const loadData = () => {
    Promise.all([api.get('/admin/stats'), api.get('/admin/users')])
      .then(([s, u]) => {
        setStats(s);
        setUsers(u);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(loadData, []);

  // Универсальный обработчик полей формы
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Создание пользователя через API
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccess('');

    // Клиентская валидация (сервер проверит ещё раз)
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) {
      setFormError('Заполните имя, email и пароль (минимум 6 символов).');
      return;
    }

    setSending(true);
    try {
      await api.post('/admin/users', form);
      setSuccess(`Пользователь ${form.email} создан.`);
      setForm(EMPTY_FORM);
      setShowForm(false);
      loadData(); // обновляем таблицу пользователей
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Настройки карточек статистики
  const cards = stats
    ? [
        {
          label: 'Всего заявок',
          value: stats.total,
          icon: 'bi-inbox',
          color: 'text-bg-primary',
        },
        {
          label: 'Открытых',
          value: stats.open,
          icon: 'bi-exclamation-circle',
          color: 'text-bg-danger',
        },
        {
          label: 'В работе',
          value: stats.in_progress,
          icon: 'bi-arrow-repeat',
          color: 'text-bg-warning',
        },
        {
          label: 'Решено',
          value: stats.resolved,
          icon: 'bi-check-circle',
          color: 'text-bg-success',
        },
        {
          // Среднее время реакции IT-отдела (приходит с сервера в минутах)
          label: 'Средняя реакция IT',
          value:
            stats.avg_reaction_minutes != null
              ? formatDuration(stats.avg_reaction_minutes)
              : '—',
          icon: 'bi-stopwatch',
          color: 'text-bg-info',
        },
      ]
    : [];

  return (
    <>
      {/* Шапка: заголовок + кнопка показа формы */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <h2 className="mb-0 fw-bold">
          <i className="bi bi-speedometer2 me-2" />
          Админ-панель
        </h2>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          <i className={`bi ${showForm ? 'bi-x-lg' : 'bi-person-plus'} me-1`} />
          {showForm ? 'Скрыть форму' : 'Добавить пользователя'}
        </button>
      </div>

      {/* Служебные сообщения */}
      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success py-2">{success}</div>}

      {/* ---------- Форма создания пользователя ---------- */}
      {showForm && (
        <div className="card mb-4">
          <div className="card-body">
            <h5 className="fw-bold mb-3">
              <i className="bi bi-person-plus me-2" />
              Новый пользователь
            </h5>

            {formError && <div className="alert alert-danger py-2">{formError}</div>}

            <form onSubmit={handleCreateUser}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Имя и фамилия *</label>
                  <input
                    type="text"
                    name="name"
                    className="form-control"
                    placeholder="Иван Иванов"
                    value={form.name}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    placeholder="ivan@company.ru"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Пароль *</label>
                  <input
                    type="text"
                    name="password"
                    className="form-control"
                    placeholder="Минимум 6 символов"
                    value={form.password}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Роль</label>
                  <select
                    name="role"
                    className="form-select"
                    value={form.role}
                    onChange={handleChange}
                  >
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Отдел</label>
                  <input
                    type="text"
                    name="department"
                    className="form-control"
                    placeholder="Бухгалтерия"
                    value={form.department}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="mt-3 d-flex justify-content-end">
                <button type="submit" className="btn btn-primary" disabled={sending}>
                  {sending ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Создание...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg me-1" />
                      Создать пользователя
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- Карточки статистики ---------- */}
      <div className="row g-3 mb-4">
        {cards.map((c) => (
          <div className="col-6 col-md-4 col-xl-2" key={c.label}>
            <div className={`card ${c.color} h-100`}>
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <div className="small opacity-75">{c.label}</div>
                    <div className="fs-3 fw-bold">{c.value}</div>
                  </div>
                  <i className={`bi ${c.icon} fs-1 opacity-50`} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ---------- Таблица пользователей ---------- */}
      <h4 className="mb-3 fw-bold">
        <i className="bi bi-people me-2" />
        Пользователи системы
      </h4>
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="ps-4">ID</th>
                <th>Имя</th>
                <th>Email</th>
                <th>Роль</th>
                <th>Отдел</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="text-muted ps-4">{u.id}</td>
                  <td className="fw-semibold">{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${ROLE_BADGES[u.role]}`}>
                      {ROLE_LABELS[u.role]}
                    </span>
                  </td>
                  <td>{u.department}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}