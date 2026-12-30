import { useRef } from 'react';
import { useApiData } from '../hooks/useApiData';
import { getErrorMessage } from '../services/errorMessage';
import { getMyReview } from '../services/reviewApi';
import Icon from './Icon';
import Modal from './Modal';
import ProductImage from './ProductImage';
import ReviewForm from './ReviewForm';

/**
 * Hộp thoại đánh giá 1 sản phẩm đã mua (US-15), mở từ dòng của đơn Đã giao. item là dòng đơn. Đã
 * đánh giá thì ô hiện sẵn đánh giá cũ để sửa (BR-18).
 */
function ReviewDialog({ item, onSaved, onClose }) {
  const closeRef = useRef(null);
  const { data, error, reload } = useApiData(item.productId, getMyReview);
  return (
    <Modal
      className="review-dialog"
      aria-label={`Đánh giá ${item.productName}`}
      initialFocusRef={closeRef}
      onClose={onClose}
    >
      <div className="review-dialog-head">
        <ProductImage
          src={item.thumbnailUrl}
          productId={item.productId}
          categoryName={item.categoryName}
        />
        <div>
          <h2>{item.productName}</h2>
          {item.variantLabel && <p className="muted small">Phân loại: {item.variantLabel}</p>}
        </div>
        <button type="button" className="icon-btn" onClick={onClose} ref={closeRef}>
          <Icon name="close" size={18} />
          <span className="visually-hidden">Đóng</span>
        </button>
      </div>
      {error && (
        <div className="alert alert-error" role="alert">
          <p>{getErrorMessage(error, 'Không tải được đánh giá')}</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
            Thử lại
          </button>
        </div>
      )}
      {!data && !error && <p className="muted">Đang tải...</p>}
      {data && (
        <ReviewForm
          productId={item.productId}
          review={data.review}
          onSaved={onSaved}
          onCancel={onClose}
        />
      )}
    </Modal>
  );
}

export default ReviewDialog;
