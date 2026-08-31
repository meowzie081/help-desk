// ============================================================
// ProtectedRoute.jsx — защита маршрутов.
// 1) Не пускает гостей (без токена) — редирект на /login.
// 2) Опционально проверяет роль (props roles — массив ролей).
// ============================================================
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    // Роль не подходит — возвращаем на главную
    return <Navigate to="/" replace />;
  }

  return children;
}