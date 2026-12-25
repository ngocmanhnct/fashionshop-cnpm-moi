import { formatShortTime, ORDER_STATUS_ICONS, ORDER_STATUS_LABELS } from '../services/orderLabels';
import Icon from './Icon';

const STEPS = ['PENDING', 'PROCESSING', 'SHIPPING', 'DELIVERED'];

/**
 * Tiến trình đơn hàng theo thứ tự trạng thái (BR-12); đơn hủy chỉ còn 2 mốc: đã đặt, đã hủy. Hệ
 * thống không lưu giờ của từng lần đổi trạng thái, nên chỉ mốc đặt hàng và mốc hiện tại có giờ.
 */
function OrderTimeline({ order }) {
  const steps = order.status === 'CANCELLED' ? ['PENDING', 'CANCELLED'] : STEPS;
  const current = steps.indexOf(order.status);
  return (
    <ol className="order-panel order-timeline" aria-label="Tiến trình đơn hàng">
      {steps.map((status, index) => {
        const done = index < current || index === 0 || order.status === 'DELIVERED';
        const time =
          index === 0 ? order.createdAt : index === current ? order.updatedAt : undefined;
        const state = done ? 'is-done' : index === current ? 'is-current' : '';
        return (
          <li
            key={status}
            className={`${state} step-${status.toLowerCase()}`}
            aria-current={index === current ? 'step' : undefined}
          >
            <span className="order-step-mark">
              <Icon name={done ? 'check' : ORDER_STATUS_ICONS[status]} size={20} />
            </span>
            <div>
              <strong>{index === 0 ? 'Đơn hàng đã được đặt' : ORDER_STATUS_LABELS[status]}</strong>
              {time && <span className="muted small">{formatShortTime(time)}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default OrderTimeline;
