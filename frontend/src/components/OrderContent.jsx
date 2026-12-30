import { Link } from 'react-router';
import { formatPrice } from '../services/format';
import Icon from './Icon';
import PaymentInfo from './PaymentInfo';
import ProductImage from './ProductImage';

/**
 * Phần thân chi tiết đơn hàng: bên trái là sản phẩm và giá như lúc đặt (BR-15), bên phải là người
 * nhận (BR-29), thanh toán và tổng chi phí. itemAction(item) (không bắt buộc) thêm 1 thao tác dưới
 * mỗi dòng, vd "Đánh giá". children (không bắt buộc) nằm cuối cột phải, vd hàng nút của đơn.
 */
function OrderContent({ order, itemAction, children }) {
  return (
    <div className="order-columns">
      <section className="order-panel">
        <h2>
          <Icon name="box" size={22} />
          Sản phẩm trong đơn
        </h2>
        <ul className="order-items">
          {order.items.map((item) => (
            <li key={item.variantId}>
              <span className="order-item-image">
                <ProductImage
                  src={item.thumbnailUrl}
                  productId={item.productId}
                  categoryName={item.categoryName}
                />
              </span>
              <div className="order-item-name">
                <Link to={`/products/${item.productId}`}>{item.productName}</Link>
                {item.variantLabel && <p className="muted small">Phân loại: {item.variantLabel}</p>}
                {item.quantity > 1 && (
                  <p className="muted small">Đơn giá: {formatPrice(item.unitPrice)}</p>
                )}
              </div>
              <span className="order-item-quantity">
                <span className="visually-hidden">Số lượng: </span>
                {item.quantity}
              </span>
              <strong>{formatPrice(item.lineTotal)}</strong>
              {itemAction?.(item)}
            </li>
          ))}
        </ul>
      </section>

      <div className="order-side">
        <section className="order-panel">
          <h2>
            <Icon name="truck" size={22} />
            Thông tin giao hàng
          </h2>
          <dl className="order-delivery">
            <div>
              <Icon name="pin" size={18} />
              <dt>Người nhận</dt>
              <dd>
                {order.recipientName} • {order.phone}
              </dd>
            </div>
            <div>
              <Icon name="home" size={18} />
              <dt>Địa chỉ</dt>
              <dd>{order.addressDetail}</dd>
            </div>
          </dl>
        </section>

        <PaymentInfo order={order} />

        <section className="order-panel">
          <h2>
            <Icon name="calculator" size={22} />
            Tổng chi phí
          </h2>
          <p className="cart-summary-row">
            <span>Tổng tiền hàng</span>
            <span>{formatPrice(order.subtotal)}</span>
          </p>
          <p className="cart-summary-row">
            <span>Phí vận chuyển</span>
            <span>{order.shippingFee === 0 ? 'Miễn phí' : formatPrice(order.shippingFee)}</span>
          </p>
          {order.discount > 0 && (
            <p className="cart-summary-row">
              <span>Giảm giá{order.voucherCode && ` (${order.voucherCode})`}</span>
              <span>−{formatPrice(order.discount)}</span>
            </p>
          )}
          <p className="cart-summary-row order-grand-total">
            <span>Tổng thanh toán</span>
            <strong>{formatPrice(order.total)}</strong>
          </p>
        </section>
        {children}
      </div>
    </div>
  );
}

export default OrderContent;
