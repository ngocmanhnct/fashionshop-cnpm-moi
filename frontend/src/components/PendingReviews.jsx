import { useState } from 'react';
import { Link } from 'react-router';
import { formatDateTime } from '../services/orderLabels';
import ProductImage from './ProductImage';
import ReviewForm from './ReviewForm';

/**
 * Thẻ "Chờ đánh giá" ở trang Đơn hàng của tôi (US-15): các sản phẩm đã nhận mà chưa đánh giá, bấm
 * "Đánh giá" là chấm sao ngay tại chỗ, không phải mở lại trang sản phẩm. data là kết quả của
 * getPendingReviews; doneIds là sản phẩm vừa đánh giá (trang giữ), hiện dấu "Đã đánh giá" đến lần
 * tải trang sau.
 */
function PendingReviews({ data, doneIds, onReviewed }) {
  const [openId, setOpenId] = useState(null);
  const remaining = data.total - doneIds.length;

  return (
    <section className="pending-reviews">
      <h2>Chờ đánh giá {remaining > 0 && <span className="muted">({remaining})</span>}</h2>
      <p className="muted small">
        Sản phẩm bạn đã nhận. Chấm sao ngay ở đây để giúp người mua sau chọn đúng.
      </p>
      <ul className="pending-review-list">
        {data.items.map((item) => {
          const done = doneIds.includes(item.productId);
          const open = openId === item.productId;
          return (
            <li key={item.productId} className="pending-review">
              <div className="pending-review-head">
                <ProductImage
                  productId={item.productId}
                  categoryName={item.categoryName}
                  className="pending-review-image"
                />
                <div className="pending-review-info">
                  <Link to={`/products/${item.productId}`}>{item.productName}</Link>
                  <p className="muted small">
                    {item.variantLabel && `${item.variantLabel} · `}
                    <Link to={`/orders/${item.orderId}`}>Đơn #{item.orderId}</Link> ·{' '}
                    {formatDateTime(item.orderedAt)}
                  </p>
                </div>
                {done ? (
                  <span className="pending-review-done small">✓ Đã đánh giá</span>
                ) : (
                  <button
                    type="button"
                    className={open ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm'}
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : item.productId)}
                  >
                    {open ? 'Đóng' : 'Đánh giá'}
                  </button>
                )}
              </div>
              {open && !done && (
                <ReviewForm
                  productId={item.productId}
                  review={null}
                  onSaved={() => {
                    onReviewed(item.productId);
                    setOpenId(null);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      {data.total > data.items.length && (
        <p className="muted small">
          Còn {data.total - data.items.length} sản phẩm khác, hiện sau khi bạn đánh giá các sản phẩm
          trên.
        </p>
      )}
    </section>
  );
}

export default PendingReviews;
