// ============================================================
// pages/TicketDetail.jsx — карточка заявки + чат.
// Создатель видит кнопку «Отменить заявку», пока она не решена.
// ============================================================
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { STATUS_OPTIONS, ROLE_LABELS } from '../constants';
import { formatDate, diffMinutes, formatDuration } from '../utils/format';

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [sending, setSending] = useState(false);

  const isStaff = user.role === 'agent' || user.role === 'admin';

  useEffect(() => {
    api
      .get(`/tickets/${id}`)
      .then(setTicket)
      .catch((err) => setError(err.message));
  }, [id]);

  // Смена статуса (agent/admin)
  const handleStatusChange = async (status) => {
    try {
      await api.patch(`/tickets/${id}`, { status });
      setTicket((prev) => ({ ...prev, status }));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  // «Взять в работу»
  const handleTakeTicket = async () => {
    try {
      await api.patch(`/tickets/${id}`, { status: 'in_progress', assignee_id: user.id });
      setTicket((prev) => ({
        ...prev,
        status: 'in_progress',
        assignee_id: user.id,
        assignee_name: user.name,
      }));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  // Отмена заявки создателем (с подтверждением)
  const isCreator = ticket && ticket.creator_id === user.id;
  const canCancel = isCreator && ['open', 'in_progress'].includes(ticket?.status);

  const handleCancel = async () => {
    if (!window.confirm('Отменить эту заявку? Действие нельзя отменить.')) return;
    try {
      await api.patch(`/tickets/${id}`, { status: 'canceled' });
      setTicket((prev) => ({ ...prev, status: 'canceled' }));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  // Отправка комментария
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSending(true);
    try {
      const comment = await api.post('/comments', { ticket_id: Number(id), text: commentText });
      setTicket((prev) => ({ ...prev, comments: [...prev.comments, comment] }));
      setCommentText('');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  if (error && !ticket) return <div className="alert alert-danger">{error}</div>;
  if (!ticket) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  return (
    <>
      <button className="btn btn-link text-decoration-none px-0 mb-2" onClick={() => navigate('/')}>
        <i className="bi bi-arrow-left me-1" />
        Назад к списку
      </button>

      {error && ticket && <div className="alert alert-danger">{error}</div>}

      {/* ---------- Карточка заявки ---------- */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
            <h3 className="mb-2 fw-bold">
              <span className="text-muted me-2">#{ticket.id}</span>
              {ticket.title}
            </h3>
            <StatusBadge status={ticket.status} />
          </div>

          <div className="d-flex flex-wrap gap-2 mb-3">
            <span className="meta-pill">
              <i className="bi bi-folder2 me-1" />
              {ticket.category_name}
            </span>
            <span className="meta-pill">
              <PriorityBadge priority={ticket.priority} />
            </span>
            <span className="meta-pill">
              <i className="bi bi-person me-1" />
              {ticket.creator_name}
            </span>
            <span className="meta-pill">
              <i className="bi bi-tools me-1" />
              {ticket.assignee_name || 'не назначен'}
            </span>
            <span className="meta-pill">
              <i className="bi bi-clock me-1" />
              {formatDate(ticket.created_at)}
            </span>
            {/* Время реакции IT-отдела (скрываем для отменённых заявок) */}
            {ticket.status !== 'canceled' && (
              <span className="meta-pill">
                <i className="bi bi-stopwatch me-1" />
                {ticket.reacted_at
                  ? `Реакция IT: ${formatDuration(diffMinutes(ticket.created_at, ticket.reacted_at))}`
                  : ['open', 'in_progress'].includes(ticket.status)
                    ? `Ожидает реакции: ${formatDuration(diffMinutes(ticket.created_at, new Date()))}`
                    : 'Реакция не зафиксирована'}
              </span>
            )}
          </div>

          <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
            {ticket.description}
          </p>

          {/* Панель управления для IT-отдела */}
          {isStaff && (
            <div className="border-top mt-3 pt-3 d-flex flex-wrap align-items-center gap-2">
              {user.role === 'agent' && ticket.status === 'open' && ticket.assignee_id !== user.id && (
                <button className="btn btn-outline-primary btn-sm" onClick={handleTakeTicket}>
                  <i className="bi bi-person-plus me-1" />
                  Взять в работу
                </button>
              )}
              <label className="form-label mb-0 small text-muted me-1">Статус:</label>
              <select
                className="form-select form-select-sm w-auto"
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Отмена заявки — только для создателя */}
          {canCancel && (
            <div className={`${isStaff ? 'border-top mt-3 pt-3' : 'border-top mt-3 pt-3'}`}>
              <button className="btn btn-outline-danger btn-sm" onClick={handleCancel}>
                <i className="bi bi-slash-circle me-1" />
                Отменить заявку
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ---------- Чат по заявке ---------- */}
      <h5 className="mb-3 fw-bold">
        <i className="bi bi-chat-dots me-2" />
        Комментарии ({ticket.comments.length})
      </h5>

      {ticket.comments.length === 0 ? (
        <p className="text-muted">Пока нет комментариев. Напишите первый!</p>
      ) : (
        <div className="d-flex flex-column gap-3 mb-4">
          {ticket.comments.map((c) => {
            const isOwn = c.author_id === user.id;
            return (
              <div key={c.id} className={`d-flex ${isOwn ? 'justify-content-end' : ''}`}>
                <div className={`bubble ${isOwn ? 'bubble-own' : 'bubble-other'}`}>
                  <div
                    className={`d-flex justify-content-between gap-3 small fw-semibold mb-1 ${
                      isOwn ? 'text-white-50' : 'text-muted'
                    }`}
                  >
                    <span>
                      {c.author_name}
                      {ROLE_LABELS[c.author_role] && ` · ${ROLE_LABELS[c.author_role]}`}
                    </span>
                    <span>{formatDate(c.created_at)}</span>
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Форма ответа */}
      <div className="card">
        <div className="card-body">
          <form onSubmit={handleAddComment}>
            <label className="form-label">Ваш ответ</label>
            <textarea
              className="form-control mb-2"
              rows="3"
              placeholder="Напишите сообщение..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <div className="d-flex justify-content-end">
              <button type="submit" className="btn btn-primary" disabled={sending || !commentText.trim()}>
                {sending ? (
                  <span className="spinner-border spinner-border-sm me-2" />
                ) : (
                  <i className="bi bi-send me-1" />
                )}
                Отправить
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}