import { useState } from 'react';
import { Link } from 'react-router';
import Icon from '../components/Icon';
import { VoucherCatArt } from '../components/VoucherArt';
import VoucherTicket from '../components/VoucherTicket';
import { useApiData } from '../hooks/useApiData';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/errorMessage';
import { getMyVouchers } from '../services/voucherApi';

/**
 * Trang "Mã của tôi" /offers (US-24): các mã giảm giá cửa hàng tặng riêng cho khách và còn dùng
 * được, hết hạn sớm nhất trước. Ở trang thanh toán khách bấm chọn mã, không cần gõ lại.
 */
function OffersPage() {
  const { data, error, loading, reload } = useApiData('my-vouchers', getMyVouchers);
  const showToast = useToast();
  const [copyError, setCopyError] = useState('');

  const copyCode = async (code) => {
    setCopyError('');
    try {
      // Trình duyệt chỉ có navigator.clipboard ở localhost và HTTPS; thiếu thì rơi vào catch.
      await navigator.clipboard.writeText(code);
      showToast(`Đã sao chép mã ${code}`);
    } catch {
      setCopyError(`Trình duyệt không cho sao chép, hãy tự chép mã ${code}`);
    }
  };

  return (
    <div>
      <header className="address-heading">
        <span className="address-heading-icon">
          <Icon name="ticket" size={28} />
        </span>
        <div>
          <h1>Mã của tôi</h1>
          <p>Quản lý mã giảm giá và ưu đãi của bạn tại đây</p>
        </div>
      </header>
      {loading && <p className="muted">Đang tải...</p>}
      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, 'Không tải được mã giảm giá')}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Thử lại
          </button>
        </div>
      )}
      {copyError && (
        <p className="alert alert-error" role="alert">
          {copyError}
        </p>
      )}
      {data?.length > 0 && (
        <ul className="offer-list">
          {data.map((voucher) => (
            <VoucherTicket
              key={voucher.code}
              voucher={voucher}
              onCopy={() => copyCode(voucher.code)}
            />
          ))}
        </ul>
      )}
      {data && (
        <section className="offer-more" aria-labelledby="them-ma-giam-gia">
          <VoucherCatArt className="offer-more-art" />
          <div>
            <h2 id="them-ma-giam-gia">
              {data.length > 0 ? 'Bạn chưa có mã nào khác' : 'Bạn chưa có mã nào'}
            </h2>
            <p>Hãy theo dõi các chương trình khuyến mãi để nhận nhiều ưu đãi hấp dẫn nhé!</p>
            <Link to="/products" className="btn btn-ghost">
              <Icon name="refresh" size={18} />
              Xem khuyến mãi
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export default OffersPage;
