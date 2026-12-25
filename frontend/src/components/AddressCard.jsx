import Icon from './Icon';
import MapPinArt from './MapPinArt';

/**
 * Một địa chỉ trong trang sổ địa chỉ. Địa chỉ mặc định có nhãn, viền tím và hình vẽ bản đồ; địa chỉ
 * khác có thêm nút "Đặt làm mặc định".
 */
function AddressCard({ address, onEdit, onSetDefault, onDelete }) {
  return (
    <li className={address.isDefault ? 'address-card is-default' : 'address-card'}>
      <div className="address-card-art">
        {address.isDefault ? (
          <MapPinArt />
        ) : (
          <span className="address-heading-icon">
            <Icon name="pin" size={26} />
          </span>
        )}
      </div>
      <div className="address-card-info">
        <h2>{address.recipientName}</h2>
        <p>
          <Icon name="phone" />
          {address.phone}
        </p>
        <p>
          <Icon name="pin" />
          <span>{address.addressDetail}</span>
        </p>
      </div>
      <div className="address-card-top">
        {address.isDefault && (
          <span className="address-default">
            <Icon name="home" size={18} />
            Địa chỉ mặc định
          </span>
        )}
        <div className="address-card-actions">
          {!address.isDefault && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onSetDefault}>
              Đặt làm mặc định
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>
            <Icon name="pencil" size={16} />
            Chỉnh sửa
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={onDelete}>
            <Icon name="trash" size={16} />
            Xóa
          </button>
        </div>
      </div>
    </li>
  );
}

export default AddressCard;
