import { useId, useState } from 'react';
import { useToast } from '../hooks/useToast';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { saveMyReview } from '../services/reviewApi';

const MAX_COMMENT = 1000;
// Chữ hiện cạnh hàng sao, theo số sao đã chọn (0 = chưa chọn).
const RATING_WORDS = ['Chọn số sao', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Rất tốt'];

/**
 * Ô đánh giá của khách hàng đã nhận sản phẩm (US-15): chọn 1 đến 5 sao và viết nhận xét. Đã đánh
 * giá thì hiện sẵn đánh giá cũ, gửi lại là sửa (BR-18). onSaved(review) gọi sau khi lưu xong. Một
 * trang có thể có nhiều ô (danh sách chờ đánh giá) nên tên nhóm nút chọn sao là riêng mỗi ô.
 * onCancel (không bắt buộc): có thì thêm nút Hủy, dùng khi ô nằm trong hộp thoại.
 */
function ReviewForm({ productId, review, onSaved, onCancel }) {
  const showToast = useToast();
  const ratingName = useId();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [hasReview, setHasReview] = useState(review != null);
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (rating === 0) {
      setStatus({ type: 'error', message: 'Hãy chọn số sao' });
      return;
    }
    setStatus({ type: 'saving', message: '' });
    try {
      const saved = await saveMyReview(productId, { rating, comment });
      setHasReview(true);
      setStatus({ type: 'idle', message: '' });
      showToast('Đã lưu đánh giá của bạn.');
      onSaved(saved);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      const message =
        fieldErrors.rating ||
        fieldErrors.comment ||
        getErrorMessage(err, 'Không lưu được đánh giá');
      setStatus({ type: 'error', message });
    }
  };

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <fieldset className="review-rating">
        <legend>{hasReview ? 'Đánh giá của bạn' : 'Đánh giá sản phẩm bạn đã mua'}</legend>
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} className={star <= rating ? 'is-on' : undefined}>
            <input
              type="radio"
              name={ratingName}
              value={star}
              checked={rating === star}
              onChange={() => {
                setRating(star);
                setStatus({ type: 'idle', message: '' });
              }}
              aria-label={`${star} sao`}
            />
            <span aria-hidden="true">★</span>
          </label>
        ))}
        <span className="review-rating-word">{RATING_WORDS[rating]}</span>
      </fieldset>
      <label className="field">
        <span className="field-label">Nhận xét (không bắt buộc)</span>
        <textarea
          value={comment}
          maxLength={MAX_COMMENT}
          rows={4}
          placeholder="Chất liệu, kiểu dáng, độ vừa vặn..."
          onChange={(event) => setComment(event.target.value)}
        />
      </label>
      <p className="review-count muted small">
        {comment.length}/{MAX_COMMENT}
      </p>
      {status.type === 'error' && (
        <p className="alert alert-error small" role="alert">
          {status.message}
        </p>
      )}
      <div className="review-form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Hủy
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={status.type === 'saving'}>
          {hasReview ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
        </button>
      </div>
    </form>
  );
}

export default ReviewForm;
