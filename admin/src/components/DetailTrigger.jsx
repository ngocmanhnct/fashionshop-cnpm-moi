import { useState } from 'react';

/**
 * Tên (hoặc mã) bấm vào thì mở hộp xem chi tiết. detail là component hộp chi tiết
 * (vd ProductDetailModal), nhận các prop còn lại và onClose.
 */
function DetailTrigger({ detail: Detail, className = '', children, ...detailProps }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`link-button ${className}`.trim()}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open && <Detail {...detailProps} onClose={() => setOpen(false)} />}
    </>
  );
}

export default DetailTrigger;
