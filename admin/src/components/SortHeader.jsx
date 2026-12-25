import Icon from './Icon';

const DIRECTIONS = {
  ASC: { ariaSort: 'ascending', icon: 'arrowUp' },
  DESC: { ariaSort: 'descending', icon: 'arrowDown' },
};

/**
 * Tiêu đề cột bấm được để sắp xếp: tăng → giảm → bỏ xếp. sort là cách xếp đang dùng của cả bảng
 * (vd 'PRICE_ASC', '' = mặc định), column là phần tên của cột này (vd 'PRICE').
 */
function SortHeader({ column, sort, onSort, children }) {
  const ascending = `${column}_ASC`;
  const descending = `${column}_DESC`;
  const direction = { [ascending]: DIRECTIONS.ASC, [descending]: DIRECTIONS.DESC }[sort];
  const next = { [ascending]: descending, [descending]: '' }[sort] ?? ascending;

  return (
    <th aria-sort={direction?.ariaSort ?? 'none'}>
      <button type="button" className="sort-header" onClick={() => onSort(next)}>
        {children}
        <Icon name={direction?.icon ?? 'sort'} size={14} />
      </button>
    </th>
  );
}

export default SortHeader;
