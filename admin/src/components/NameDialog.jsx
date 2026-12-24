import { useId, useRef, useState } from 'react';
import { getErrorMessage } from '../services/errorMessage';
import FormField from './FormField';
import Modal from './Modal';

/**
 * Hộp thoại thêm (không có item) hoặc đổi tên mục chỉ có tên (danh mục, thương hiệu). onSubmit(name)
 * lỗi thì hộp vẫn mở và hiện lỗi ngay dưới ô nhập.
 */
function NameDialog({ noun, item, onSubmit, onClose }) {
  const titleId = useId();
  const inputRef = useRef(null);
  const [name, setName] = useState(item?.name ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(`Vui lòng nhập tên ${noun}`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit(trimmed);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Modal
      className="confirm-dialog"
      aria-labelledby={titleId}
      initialFocusRef={inputRef}
      onClose={onClose}
    >
      <h2 id={titleId}>
        {item ? 'Sửa' : 'Thêm'} {noun}
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <FormField label={`Tên ${noun}`} error={error}>
          <input
            ref={inputRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
          />
        </FormField>
        <div className="confirm-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {item ? 'Lưu' : 'Thêm'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default NameDialog;
