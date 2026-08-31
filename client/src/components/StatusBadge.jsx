// components/StatusBadge.jsx — цветной бейдж статуса заявки
import { STATUS_BADGES, STATUS_LABELS } from '../constants';

export default function StatusBadge({ status }) {
  const color = STATUS_BADGES[status] || 'text-bg-secondary';
  const label = STATUS_LABELS[status] || status;
  return <span className={`badge ${color}`}>{label}</span>;
}