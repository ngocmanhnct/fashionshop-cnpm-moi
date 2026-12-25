import { useId, useRef } from 'react';
import { t } from '../i18n';
import { getErrorMessage } from '../services/errorMessage';
import Modal from './Modal';

/**
 * Khung hộp xem chi tiết của trang quản trị: chỉ xem, không có ô nhập. badge hiện cạnh tiêu đề;
 * actions là nút sửa hoặc liên kết sang trang riêng, nằm cạnh nút Đóng. request là kết quả của
 * useApiData khi phải tải thêm: đang tải hoặc lỗi thì hiện thay cho children.
 */
function DetailModal({ title, badge, actions, request, onClose, children }) {
  const titleId = useId();
  const closeRef = useRef(null);
  return (
    <Modal
      className="detail-modal"
      aria-labelledby={titleId}
      initialFocusRef={closeRef}
      onClose={onClose}
    >
      <div className="detail-modal-head">
        <h2 id={titleId}>{title}</h2>
        {badge}
      </div>
      {request?.loading && <p className="muted">{t('common.loading')}</p>}
      {request?.error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(request.error, t('common.detailError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={request.reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {!request?.loading && !request?.error && children}
      <div className="detail-modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} ref={closeRef}>
          {t('common.close')}
        </button>
        {actions}
      </div>
    </Modal>
  );
}

export default DetailModal;
