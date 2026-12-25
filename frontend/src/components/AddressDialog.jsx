import { useId, useRef } from 'react';
import AddressForm from './AddressForm';
import Icon from './Icon';
import Modal from './Modal';

/** Hộp thoại thêm địa chỉ (không truyền address) hoặc sửa address. onSubmit như của AddressForm. */
function AddressDialog({ address, onSubmit, onClose }) {
  const titleId = useId();
  const closeRef = useRef(null);
  return (
    <Modal
      className="address-dialog"
      aria-labelledby={titleId}
      initialFocusRef={closeRef}
      onClose={onClose}
    >
      <div className="address-dialog-head">
        <h2 id={titleId}>{address ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ mới'}</h2>
        <button type="button" className="icon-btn" onClick={onClose} ref={closeRef}>
          <Icon name="close" size={18} />
          <span className="visually-hidden">Đóng</span>
        </button>
      </div>
      <AddressForm
        initial={address}
        submitLabel={address ? 'Lưu thay đổi' : 'Lưu địa chỉ'}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Modal>
  );
}

export default AddressDialog;
