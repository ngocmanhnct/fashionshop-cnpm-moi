import { useState } from 'react';
import { t } from '../i18n';
import RowAction from './RowAction';

/**
 * Chuyển trang cho dữ liệu dạng PageResponse của backend (page đếm từ 0): nút lùi, nút tới và ô số
 * trang sửa được, nhấn Enter để tới trang đó. Rời ô mà chưa nhấn Enter thì ô hiện lại trang đang xem.
 */
function Pagination({ page, totalPages, onChange }) {
  // Số đang gõ, null là không gõ: ô hiện trang đang xem.
  const [draft, setDraft] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const [shownPage, setShownPage] = useState(page);

  const resetDraft = () => {
    setDraft(null);
    setInvalid(false);
  };

  // Trang vừa đổi (tải xong, bấm nút, lọc lại): bỏ số đang gõ.
  if (shownPage !== page) {
    setShownPage(page);
    resetDraft();
  }

  if (totalPages <= 1) return null;

  const value = draft ?? String(page + 1);

  const handleChange = (event) => {
    setDraft(event.target.value.replace(/\D/g, ''));
    setInvalid(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const target = Number(value);
    if (target < 1 || target > totalPages) {
      setInvalid(true);
      return;
    }
    if (target === page + 1) resetDraft();
    else onChange(target - 1);
  };

  return (
    <div className="pagination">
      <RowAction
        icon="chevronLeft"
        label={t('common.previousPage')}
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      />
      <form className="page-jump muted" onSubmit={handleSubmit} noValidate>
        {t('common.page')}
        <input
          aria-label={t('common.pageNumber')}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          enterKeyHint="go"
          value={value}
          onChange={handleChange}
          onFocus={(event) => event.target.select()}
          onBlur={resetDraft}
        />
        <span>/ {totalPages}</span>
      </form>
      <RowAction
        icon="chevronRight"
        label={t('common.nextPage')}
        disabled={page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
      />
      {invalid && (
        <p className="field-error" role="alert">
          {t('common.pageRange', { totalPages })}
        </p>
      )}
    </div>
  );
}

export default Pagination;
