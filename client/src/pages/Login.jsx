// ============================================================
// pages/Login.jsx — страница входа.
// ============================================================
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/');
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Кнопки быстрого входа для демонстрации
  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('123456');
    setError('');
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-6 col-lg-5 col-xl-4">
        <div className="card overflow-hidden mt-3">
          {/* Градиентная шапка с логотипом */}
          <div className="login-header text-white text-center py-4">
            <div className="d-flex justify-content-center">
              <span className="brand-icon brand-icon-lg">
                <i className="bi bi-life-preserver" />
              </span>
            </div>
            <h3 className="mt-3 mb-0 fw-bold">Help Desk</h3>
            <div className="small opacity-75">Система управления IT-заявками</div>
          </div>

          <div className="card-body p-4">
            {error && <div className="alert alert-danger py-2">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="you@company.ru"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="mb-4">
                <label className="form-label">Пароль</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Вход...
                  </>
                ) : (
                  <>
                    <i className="bi bi-box-arrow-in-right me-2" />
                    Войти
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Демо-аккаунты для быстрого входа */}
        <div className="card mt-3">
          <div className="card-body">
            <div className="text-muted small mb-2">
              Демо-доступы (пароль у всех — <b>123456</b>):
            </div>
            <div className="list-group">
              <button
                className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                onClick={() => fillDemo('user@company.ru')}
              >
                Сотрудник <code>user@company.ru</code>
              </button>
              <button
                className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                onClick={() => fillDemo('agent@company.ru')}
              >
                IT-специалист <code>agent@company.ru</code>
              </button>
              <button
                className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                onClick={() => fillDemo('admin@company.ru')}
              >
                Администратор <code>admin@company.ru</code>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}