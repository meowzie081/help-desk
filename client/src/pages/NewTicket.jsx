// ============================================================
// pages/NewTicket.jsx — форма создания новой заявки (роль user).
// ============================================================
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { PRIORITY_LABELS } from '../constants';

export default function NewTicket() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category_id: '',
    priority: 'medium',
    description: '',
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // Загружаем категории для выпадающего списка
  useEffect(() => {
    api.get('/categories').then(setCategories).catch((e) => setError(e.message));
  }, []);

  // Универсальный обработчик изменения полей
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim() || !form.description.trim() || !form.category_id) {
      setError('Пожалуйста, заполните все поля формы');
      return;
    }

    setSending(true);
    try {
      await api.post('/tickets', { ...form, category_id: Number(form.category_id) });
      navigate('/'); // заявка создана — возвращаемся к списку
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <div className="card shadow-sm">
          <div className="card-header bg-white py-3">
            <h3 className="mb-0">
              <i className="bi bi-plus-circle me-2" />Новая заявка
            </h3>
          </div>
          <div className="card-body">
            {error && <div className="alert alert-danger">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Тема заявки *</label>
                <input
                  type="text"
                  name="title"
                  className="form-control"
                  placeholder="Кратко опишите проблему"
                  value={form.title}
                  onChange={handleChange}
                />
              </div>

              <div className="row mb-3">
                <div className="col-md-6 mb-3 mb-md-0">
                  <label className="form-label">Категория *</label>
                  <select
                    name="category_id"
                    className="form-select"
                    value={form.category_id}
                    onChange={handleChange}
                  >
                    <option value="">— выберите категорию —</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Приоритет</label>
                  <select
                    name="priority"
                    className="form-select"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label">Описание проблемы *</label>
                <textarea
                  name="description"
                  rows="5"
                  className="form-control"
                  placeholder="Опишите проблему как можно подробнее: что случилось, когда, какие сообщения об ошибке появлялись..."
                  value={form.description}
                  onChange={handleChange}
                />
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={sending}>
                  {sending ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Отправка...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-send me-1" />
                      Отправить заявку
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate('/')}
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}