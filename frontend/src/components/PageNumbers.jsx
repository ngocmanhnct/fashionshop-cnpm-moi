import Icon from './Icon';

/** Trang đầu, trang cuối và các trang cạnh trang đang xem; null là chỗ bỏ qua ("…"). */
function visiblePages(page, totalPages) {
  const result = [];
  for (let i = 0; i < totalPages; i++) {
    if (i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1) result.push(i);
    else if (result.at(-1) !== null) result.push(null);
  }
  return result;
}

/** Chuyển trang bằng nút số tròn (page đếm từ 0). Chỉ có 1 trang thì không hiện. */
function PageNumbers({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="page-numbers" aria-label="Chuyển trang">
      <button
        type="button"
        className="is-prev"
        aria-label="Trang trước"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      >
        <Icon name="chevron" />
      </button>
      {visiblePages(page, totalPages).map((p, index) =>
        p === null ? (
          <span key={`gap-${index}`} className="muted">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-label={`Trang ${p + 1}`}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p + 1}
          </button>
        )
      )}
      <button
        type="button"
        className="is-next"
        aria-label="Trang sau"
        disabled={page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <Icon name="chevron" />
      </button>
    </nav>
  );
}

export default PageNumbers;
