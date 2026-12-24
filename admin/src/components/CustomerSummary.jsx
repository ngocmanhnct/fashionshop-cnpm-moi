import { formatNumber, formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';

const GENDER_LABELS = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' };

/** Ngày sinh (LocalDate "2004-05-01") dạng "01/05/2004", không qua Date để khỏi lệch múi giờ. */
function formatBirthdate(value) {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

/** Thông tin khách, thống kê đơn và nhóm hiện tại; dùng ở hộp chi tiết và trang /customers/:id. */
function CustomerSummary({ customer }) {
  return (
    <>
      <p className="muted small">
        {customer.email} · Đăng ký lúc {formatDateTime(customer.createdAt)}
      </p>

      <section className="checkout-section">
        <h2>Thông tin</h2>
        <dl className="info-grid">
          <dt>Giới tính</dt>
          <dd>{GENDER_LABELS[customer.gender] ?? '—'}</dd>
          <dt>Ngày sinh</dt>
          <dd>{formatBirthdate(customer.birthdate)}</dd>
          <dt>Số đơn đã đặt</dt>
          <dd>{formatNumber(customer.orderCount)}</dd>
          <dt>Số đơn đã giao</dt>
          <dd>{formatNumber(customer.deliveredOrderCount)}</dd>
          <dt>Tổng tiền đơn đã giao</dt>
          <dd>{formatPrice(customer.deliveredTotal)}</dd>
        </dl>
      </section>

      <SegmentSection segment={customer.segment} />
    </>
  );
}

/** Nhóm hiện tại và 3 chỉ số R, F, M lúc được phân nhóm (BR-23, BR-24). */
function SegmentSection({ segment }) {
  if (!segment) {
    return (
      <section className="checkout-section">
        <h2>Phân nhóm</h2>
        <p className="muted">
          Khách chưa được phân nhóm: chưa có đơn nào ở trạng thái Đã giao, hoặc mô hình chưa chạy.
          Khách sẽ được xếp nhóm ngay sau khi có đơn Đã giao đầu tiên.
        </p>
      </section>
    );
  }
  return (
    <section className="checkout-section">
      <h2>Phân nhóm: {segment.name}</h2>
      {segment.description && <p>{segment.description}</p>}
      <div className="rfm-grid">
        <div className="rfm-cell">
          <span className="muted small">R · Lần mua gần nhất</span>
          <strong>{formatNumber(segment.recency)} ngày trước</strong>
        </div>
        <div className="rfm-cell">
          <span className="muted small">F · Số đơn đã giao</span>
          <strong>{formatNumber(segment.frequency)} đơn</strong>
        </div>
        <div className="rfm-cell">
          <span className="muted small">M · Tổng chi tiêu</span>
          <strong>{formatPrice(segment.monetary)}</strong>
        </div>
      </div>
      <p className="muted small">Xếp nhóm lúc {formatDateTime(segment.computedAt)}.</p>
    </section>
  );
}

export default CustomerSummary;
