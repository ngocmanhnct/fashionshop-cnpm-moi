import { useState } from 'react';
import { Link } from 'react-router';
import { formatPrice } from '../services/format';
import { formatDateTime, ORDER_STATUS_LABELS } from '../services/orderLabels';
import Icon from './Icon';
import { BagArt } from './OrderArt';
import ProductImage from './ProductImage';

/**
 * Một đơn trong danh sách Đơn hàng của tôi. Bấm vào hàng thì mở, đóng phần ảnh sản phẩm bên dưới;
 * defaultOpen (đơn đầu danh sách) thì mở sẵn.
 */
function OrderCard({ order, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const href = `/orders/${order.id}`;
  const status = (
    <span className={`status status-${order.status.toLowerCase()}`}>
      {ORDER_STATUS_LABELS[order.status]}
    </span>
  );
  const more = (style) => (
    <Link
      to={href}
      className={`btn ${style} order-more`}
      aria-label={`Xem chi tiết đơn #${order.id}`}
    >
      Xem chi tiết <Icon name="arrow" size={18} />
    </Link>
  );

  return (
    <li className={open ? 'order-card is-open' : 'order-card'}>
      <div className="order-row">
        <span className="order-mark">
          <BagArt sparkle={false} />
        </span>
        <div className="order-id">
          {/* Vùng bấm của nút phủ kín cả hàng (.order-toggle::after) */}
          <button
            type="button"
            className="order-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            Đơn #{order.id}
          </button>
          <p className="muted small">
            <span className="order-date-label">Đặt lúc: </span>
            {formatDateTime(order.createdAt).replace(' ', ' • ')}
          </p>
        </div>
        {open ? (
          status
        ) : (
          <>
            <div className="order-sum">
              {status}
              <strong>{formatPrice(order.total)}</strong>
            </div>
            {more('btn-ghost')}
          </>
        )}
      </div>
      {open && <OrderProducts order={order}>{more('btn-primary')}</OrderProducts>}
    </li>
  );
}

/** Ảnh vài sản phẩm đầu, "+n" cho phần còn lại, tổng tiền và nút xem chi tiết (children). */
function OrderProducts({ order, children }) {
  const hidden = order.itemCount - order.thumbnails.length;
  return (
    <div className="order-detail">
      <ul className="order-thumbs">
        {order.thumbnails.map((item) => (
          <li key={item.variantId}>
            <Link
              to={`/products/${item.productId}`}
              title={item.productName}
              aria-label={item.productName}
            >
              <ProductImage
                src={item.thumbnailUrl}
                productId={item.productId}
                categoryName={item.categoryName}
              />
            </Link>
          </li>
        ))}
        {hidden > 0 && (
          <li>
            <span className="order-thumb-more">
              +{hidden}
              <span className="visually-hidden"> sản phẩm khác</span>
            </span>
          </li>
        )}
      </ul>
      <p className="order-total">
        <span className="muted small">Tổng tiền</span>
        <strong>{formatPrice(order.total)}</strong>
      </p>
      {children}
    </div>
  );
}

export default OrderCard;
