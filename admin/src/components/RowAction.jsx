import { Link } from 'react-router';
import Icon from './Icon';

/**
 * Nút chỉ có biểu tượng: cột Thao tác của bảng (sửa, xóa), thanh công cụ (tìm, đặt lại bộ lọc), chuyển
 * trang. label là tên nút cho trình đọc màn hình và chú thích khi rê chuột.
 * Có to thì là liên kết (state: dữ liệu kèm theo cho trang đích), không thì là nút bấm.
 */
function RowAction({ icon, label, to, state, danger = false, ...rest }) {
  const className = `btn btn-icon ${danger ? 'btn-danger' : 'btn-ghost'}`;
  const content = <Icon name={icon} size={18} />;
  if (to) {
    return (
      <Link to={to} state={state} className={className} aria-label={label} title={label}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={className} aria-label={label} title={label} {...rest}>
      {content}
    </button>
  );
}

export default RowAction;
