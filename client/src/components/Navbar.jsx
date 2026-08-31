// ============================================================
// components/Navbar.jsx — шапка сайта.
// Набор ссылок меняется в зависимости от роли пользователя.
// ============================================================
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../constants';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Подсветка активной ссылки React Router
  const navClass = ({ isActive }) => `nav-link ${isActive ? 'active fw-semibold' : ''}`;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          <i className="bi bi-life-preserver me-2" />
          Help Desk
        </Link>

        {user && (
          <>
            {/* Кнопка-гамбургер для мобильных экранов */}
            <button
              className="navbar-toggler"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#mainMenu"
            >
              <span className="navbar-toggler-icon" />
            </button>

            <div className="collapse navbar-collapse" id="mainMenu">
              <ul className="navbar-nav me-auto">
                <li className="nav-item">
                  <NavLink to="/" className={navClass} end>
                    Заявки
                  </NavLink>
                </li>

                {/* Сотрудник может создавать заявки */}
                {user.role === 'user' && (
                  <li className="nav-item">
                    <NavLink to="/tickets/new" className={navClass}>
                      Новая заявка
                    </NavLink>
                  </li>
                )}

                {/* Только админ видит админ-панель */}
                {user.role === 'admin' && (
                  <li className="nav-item">
                    <NavLink to="/admin" className={navClass}>
                      Админ-панель
                    </NavLink>
                  </li>
                )}
              </ul>

              <div className="d-flex align-items-center gap-3 py-2 py-lg-0">
                <span className="navbar-text text-white-50 small">
                  <i className="bi bi-person-circle me-1" />
                  {user.name} · {ROLE_LABELS[user.role]}
                </span>
                <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                  <i className="bi bi-box-arrow-right me-1" />
                  Выйти
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </nav>
  );
}