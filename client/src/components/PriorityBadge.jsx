// components/PriorityBadge.jsx — цветной бейдж приоритета
import { PRIORITY_BADGES, PRIORITY_LABELS } from '../constants';

export default function PriorityBadge({ priority }) {
  const color = PRIORITY_BADGES[priority] || 'text-bg-secondary';
  const label = PRIORITY_LABELS[priority] || priority;
  return (
    <span className={`badge ${color}`}>
      <i className="bi bi-flag me-1" />
      {label}
    </span>
  );
}