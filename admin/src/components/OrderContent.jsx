import { t } from '../i18n';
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
        <h2>{t('order.recipient')}</h2>
        <p>
          <strong>{order.recipientName}</strong> · {order.phone}
        </p>
        <p className="muted small">{order.addressDetail}</p>
      </section>

      <section className="checkout-section">
        <h2>{t('product.products')}</h2>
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
                {item.variantLabel && (
                  <p className="muted small">
                    {t('order.variant', { variantLabel: item.variantLabel })}
                  </p>
                )}
              </div>
              <span className="muted small">
                {t('order.lineQuantity', {
                  unitPrice: formatPrice(item.unitPrice),
                  quantity: item.quantity,
                })}
              </span>
              <strong>{formatPrice(item.lineTotal)}</strong>
            </li>
          ))}
        </ul>
        <p className="cart-summary-row">
          <span>{t('order.subtotal')}</span>
          <span>{formatPrice(order.subtotal)}</span>
        </p>
        <p className="cart-summary-row">
          <span>{t('order.shippingFee')}</span>
          <span>
            {order.shippingFee === 0 ? t('order.freeShipping') : formatPrice(order.shippingFee)}
          </span>
        </p>
        {order.discount > 0 && (
          <p className="cart-summary-row">
            <span>
              {t('order.discount')}
              {order.voucherCode && ` (${order.voucherCode})`}
            </span>
            <span>−{formatPrice(order.discount)}</span>
          </p>
        )}
        <p className="cart-summary-row cart-summary-total">
          <span>{t('order.total')}</span>
          <strong>{formatPrice(order.total)}</strong>
        </p>
      </section>
    </>
  );
}

export default OrderContent;
