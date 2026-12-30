import { Link, useParams } from 'react-router';
import { useApiData } from '../hooks/useApiData';
import { getErrorMessage } from '../services/errorMessage';
import { formatNumber } from '../services/format';
import { amountInWords, canInvoice } from '../services/invoice';
import { getOrder } from '../services/orderApi';

/**
 * Hóa đơn bán hàng /orders/:id/invoice, dùng giá và địa chỉ lúc đặt (BR-15, BR-29). Trang nằm ngoài
 * Layout để in ra chỉ có hóa đơn; "Lưu thành PDF" là chức năng in của trình duyệt.
 */
function InvoicePage() {
  const { id } = useParams();
  const { data: order, error, loading, reload } = useApiData(id, getOrder);

  if (loading) return <p className="invoice-state muted">Đang tải hóa đơn...</p>;
  if (error) {
    return (
      <div className="invoice-state alert alert-error">
        <p>{getErrorMessage(error, 'Không tải được hóa đơn')}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          Thử lại
        </button>
      </div>
    );
  }
  if (!canInvoice(order)) {
    return (
      <div className="invoice-state">
        <p className="alert alert-warning">
          Hóa đơn chỉ xuất được khi đơn đã thanh toán qua VNPay hoặc đã giao.
        </p>
        <Link to={`/orders/${order.id}`} className="btn btn-ghost">
          Xem đơn hàng
        </Link>
      </div>
    );
  }
  return <Invoice order={order} />;
}

function Invoice({ order }) {
  const [year, month, day] = (order.paidAt ?? order.createdAt).slice(0, 10).split('-');
  const online = order.paymentMethod === 'ONLINE';
  return (
    <div className="invoice-screen">
      <div className="invoice-toolbar">
        <Link to={`/orders/${order.id}`} className="btn btn-ghost">
          Quay lại đơn hàng
        </Link>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          In / Lưu PDF
        </button>
      </div>
      <article className="invoice">
        <header className="invoice-head">
          <dl className="invoice-info">
            <Field label="Đơn vị bán hàng" value="Aura Boutique" />
            <Field label="Mã số thuế" blank />
            <Field label="Địa chỉ" blank />
            <Field label="Điện thoại" blank />
          </dl>
          <p className="invoice-number">
            Số: <strong>{String(order.id).padStart(6, '0')}</strong>
          </p>
        </header>
        <h1>HÓA ĐƠN BÁN HÀNG</h1>
        <p className="invoice-date">{`Ngày ${day} tháng ${month} năm ${year}`}</p>

        <dl className="invoice-info">
          <Field label="Họ tên người mua" value={order.recipientName} />
          <Field label="Số điện thoại" value={order.phone} />
          <Field label="Địa chỉ" value={order.addressDetail} />
          <Field
            label="Hình thức thanh toán"
            value={online ? 'Chuyển khoản qua VNPay' : 'Tiền mặt khi nhận hàng (COD)'}
          />
          {online && order.paymentTransactionNo && (
            <Field label="Mã giao dịch VNPay" value={order.paymentTransactionNo} />
          )}
        </dl>

        <table className="invoice-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Tên hàng hóa</th>
              <th>ĐVT</th>
              <th>Số lượng</th>
              <th>Đơn giá (đ)</th>
              <th>Thành tiền (đ)</th>
            </tr>
            <tr className="invoice-index">
              {['1', '2', '3', '4', '5', '6 = 4 × 5'].map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={item.variantId}>
                <td>{index + 1}</td>
                <td className="invoice-name">
                  {item.variantLabel
                    ? `${item.productName} (${item.variantLabel})`
                    : item.productName}
                </td>
                <td>Cái</td>
                <td className="invoice-money">{formatNumber(item.quantity)}</td>
                <td className="invoice-money">{formatNumber(item.unitPrice)}</td>
                <td className="invoice-money">{formatNumber(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <Total label="Cộng tiền hàng" value={order.subtotal} />
            {order.discount > 0 && <Total label="Giảm giá" value={-order.discount} />}
            <Total label="Phí vận chuyển" value={order.shippingFee} />
            <Total label="Tổng cộng tiền thanh toán" value={order.total} strong />
          </tfoot>
        </table>

        <p className="invoice-words">
          Số tiền viết bằng chữ: <em>{amountInWords(order.total)}</em>
        </p>

        <div className="invoice-signs">
          <Signature title="Người mua hàng" />
          <Signature title="Người bán hàng" />
        </div>
        <p className="invoice-note">
          Phiếu dùng để đối chiếu mua hàng, không thay thế hóa đơn điện tử.
        </p>
      </article>
    </div>
  );
}

/** Một dòng thông tin; blank: cửa hàng chưa khai nên để dòng chấm điền tay. */
function Field({ label, value, blank }) {
  return (
    <div>
      <dt>{label}:</dt>
      <dd className={blank ? 'invoice-blank' : undefined}>{value}</dd>
    </div>
  );
}

function Total({ label, value, strong }) {
  return (
    <tr className={strong ? 'invoice-total' : undefined}>
      <th scope="row" colSpan={5}>
        {label}
      </th>
      <td className="invoice-money">{formatNumber(value)}</td>
    </tr>
  );
}

function Signature({ title }) {
  return (
    <div>
      <strong>{title}</strong>
      <span>(Ký, ghi rõ họ tên)</span>
    </div>
  );
}

export default InvoicePage;
