import { Link } from 'react-router';
import Icon from './Icon';

/**
 * Nút biểu tượng ở cột Thao tác của bảng (cây bút: sửa, thùng rác: xóa). label là tên nút cho trình
 * đọc màn hình và chú thích khi rê chuột. Có to thì là liên kết, không thì là nút bấm.
 */
function RowAction({ icon, label, to, danger = false, ...rest }) {
  const className = `btn btn-icon ${danger ? 'btn-danger' : 'btn-ghost'}`;
  const content = <Icon name={icon} size={18} />;
  if (to) {
    return (
      <Link to={to} className={className} aria-label={label} title={label}>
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
