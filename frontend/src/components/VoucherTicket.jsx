import { formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';
import { describeDiscount } from '../services/voucherLabels';
import Icon from './Icon';
import { VoucherArt } from './VoucherArt';

/** Một mã giảm giá được tặng, vẽ như tấm vé: mức giảm bên trái, hạn dùng và nút sao chép bên phải. */
function VoucherTicket({ voucher, onCopy }) {
  return (
    <li className="offer-card">
      <div className="offer-main">
        <VoucherArt className="offer-art" />
        <div className="offer-info">
          <span className="offer-badge">
            <Icon name="star" size={16} />
            Ưu đãi đặc biệt
          </span>
          <h2>{describeDiscount(voucher)}</h2>
          <p>
            {voucher.minOrderAmount > 0
              ? `Cho đơn từ ${formatPrice(voucher.minOrderAmount)}`
              : 'Áp dụng cho mọi đơn'}
          </p>
        </div>
      </div>
      <div className="offer-stub">
        <p>
          <Icon name="calendar" />
          Hết hạn {formatDateTime(voucher.validUntil)}
        </p>
        <p>
          <Icon name="tag" />
          <span>
            Mã: <strong>{voucher.code}</strong>
          </span>
        </p>
        <button type="button" className="btn btn-primary" onClick={onCopy}>
          <Icon name="copy" size={18} />
          <span>
            Sao chép mã <span className="visually-hidden">{voucher.code}</span>
          </span>
        </button>
      </div>
    </li>
  );
}

export default VoucherTicket;
