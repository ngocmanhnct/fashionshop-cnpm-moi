import { formatPrice } from '../services/format';
import DetailTrigger from './DetailTrigger';
import ProductDetailModal from './ProductDetailModal';

/**
 * Phần thân chi tiết đơn hàng: người nhận, sản phẩm và giá như lúc đặt (BR-15, BR-29), tổng tiền.
 * productDetail: bấm tên sản phẩm mở hộp chi tiết; không bật khi khối này đã nằm trong một hộp thoại.
 */
function OrderContent({ order, productDetail = false }) {
  return (
    <>
      <section className="checkout-section">
        <h2>Người nhận</h2>
        <p>
          <strong>{order.recipientName}</strong> · {order.phone}
        </p>
        <p className="muted small">{order.addressDetail}</p>
      </section>

      <section className="checkout-section">
        <h2>Sản phẩm</h2>
        <ul className="order-lines">
          {order.items.map((item) => (
            <li key={item.variantId} className="order-line">
              <div>
                {productDetail ? (
                  <DetailTrigger detail={ProductDetailModal} id={item.productId}>
                    {item.productName}
                  </DetailTrigger>
                ) : (
                  item.productName
                )}
                {item.variantLabel && <p className="muted small">Phân loại: {item.variantLabel}</p>}
              </div>
              <span className="muted small">
                {formatPrice(item.unitPrice)} × {item.quantity}
              </span>
              <strong>{formatPrice(item.lineTotal)}</strong>
            </li>
          ))}
        </ul>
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
        <p className="cart-summary-row cart-summary-total">
          <span>Tổng thanh toán</span>
          <strong>{formatPrice(order.total)}</strong>
        </p>
      </section>
    </>
  );
}

export default OrderContent;
