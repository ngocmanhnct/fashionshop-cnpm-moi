import { useState } from 'react';
import Icon from './Icon';
import ReviewDialog from './ReviewDialog';

/**
 * Nút đánh giá dưới 1 dòng của đơn Đã giao (US-15), bấm thì mở hộp thoại để danh sách sản phẩm
 * không bị đẩy xuống. pending = sản phẩm chưa được đánh giá (nút "Đánh giá ngay"), ngược lại là
 * "Sửa đánh giá". Lưu xong thì hộp tự đóng và gọi onSaved.
 */
function OrderItemReview({ item, pending, onSaved }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="order-item-review">
      <button
        type="button"
        className={pending ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name={pending ? 'star' : 'pencil'} size={15} />
        {pending ? 'Đánh giá ngay' : 'Sửa đánh giá'}
      </button>
      {open && (
        <ReviewDialog
          item={item}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            onSaved();
          }}
        />
      )}
    </div>
  );
}

export default OrderItemReview;
