import { useState } from 'react';
import AddressCard from '../components/AddressCard';
import AddressDialog from '../components/AddressDialog';
import Icon from '../components/Icon';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { createAddress, deleteAddress, listAddresses, updateAddress } from '../services/addressApi';
import { getErrorMessage } from '../services/errorMessage';

/**
 * Trang sổ địa chỉ /addresses (US-09): thêm, sửa, xóa, đặt địa chỉ mặc định. Đơn đã đặt giữ bản
 * sao địa chỉ nên sửa, xóa ở đây không làm đổi đơn cũ (BR-29).
 */
function AddressesPage() {
  const { data, lastData, error, reload } = useApiData('addresses', listAddresses);
  // null: không mở hộp thoại; 'new': thêm mới; đối tượng địa chỉ: đang sửa địa chỉ đó.
  const [editing, setEditing] = useState(null);
  const confirm = useConfirm();
  const showToast = useToast();
  const [actionError, setActionError] = useState('');
  const addresses = data ?? lastData;

  const handleSubmit = async (values) => {
    const isNew = editing === 'new';
    await (isNew ? createAddress(values) : updateAddress(editing.id, values));
    setEditing(null);
    showToast(isNew ? 'Đã thêm địa chỉ' : 'Đã lưu địa chỉ');
    reload();
  };

  const run = async (action, successMessage) => {
    setActionError('');
    try {
      await action();
      showToast(successMessage);
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Không cập nhật được sổ địa chỉ'));
    }
  };

  const handleDelete = async (address) => {
    const title = `Xóa địa chỉ của ${address.recipientName}?`;
    if (!(await confirm({ title, confirmLabel: 'Xóa', danger: true }))) return;
    await run(() => deleteAddress(address.id), 'Đã xóa địa chỉ');
  };

  const handleSetDefault = async (address) => {
    await run(
      () => updateAddress(address.id, { ...address, isDefault: true }),
      'Đã đổi địa chỉ mặc định'
    );
  };

  return (
    <div className="address-page">
      <header className="address-heading">
        <span className="address-heading-icon">
          <Icon name="pin" size={28} />
        </span>
        <div>
          <h1>Địa chỉ nhận hàng</h1>
          <p>Quản lý địa chỉ nhận hàng của bạn một cách dễ dàng</p>
        </div>
        {addresses?.length > 0 && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
            <Icon name="plus" size={18} />
            Thêm địa chỉ
          </button>
        )}
      </header>
      {error && !addresses && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, 'Không tải được sổ địa chỉ')}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Thử lại
          </button>
        </div>
      )}
      {!addresses && !error && <p className="muted">Đang tải...</p>}
      {actionError && (
        <p className="alert alert-error" role="alert">
          {actionError}
        </p>
      )}
      {addresses?.length > 0 && (
        <ul className="address-cards">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={() => setEditing(address)}
              onSetDefault={() => handleSetDefault(address)}
              onDelete={() => handleDelete(address)}
            />
          ))}
        </ul>
      )}
      {addresses && (
        <section className="address-new" aria-labelledby="them-dia-chi-moi">
          <span className="address-new-icon">
            <Icon name="plus" size={32} />
          </span>
          <div>
            <h2 id="them-dia-chi-moi">
              {addresses.length > 0 ? 'Thêm địa chỉ mới' : 'Bạn chưa lưu địa chỉ nào'}
            </h2>
            <p>Lưu địa chỉ của bạn để việc giao hàng nhanh chóng và thuận tiện hơn</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing('new')}>
            Thêm địa chỉ
          </button>
        </section>
      )}
      {editing && (
        <AddressDialog
          address={editing === 'new' ? undefined : editing}
          onSubmit={handleSubmit}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

export default AddressesPage;
