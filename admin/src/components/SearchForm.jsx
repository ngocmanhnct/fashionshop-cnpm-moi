import { Fragment, useState } from 'react';
import RowAction from './RowAction';

/**
 * Phần lọc của thanh công cụ trên bảng danh sách: các ô lọc (children, dùng defaultValue), nút "Tìm
 * kiếm" và nút cây chổi đưa mọi ô về mặc định. onReset đặt lại bộ lọc của trang; các ô được vẽ lại
 * theo bộ lọc mới (đổi key) nên chữ đã gõ mà chưa bấm tìm cũng mất.
 */
function SearchForm({ onSubmit, onReset, children }) {
  const [resetCount, setResetCount] = useState(0);

  const handleReset = () => {
    onReset();
    setResetCount((count) => count + 1);
  };

  return (
    <form className="inline-form" onSubmit={onSubmit}>
      <Fragment key={resetCount}>{children}</Fragment>
      <button type="submit" className="btn btn-ghost">
        Tìm kiếm
      </button>
      <RowAction icon="broom" label="Đặt lại bộ lọc" onClick={handleReset} />
    </form>
  );
}

export default SearchForm;
