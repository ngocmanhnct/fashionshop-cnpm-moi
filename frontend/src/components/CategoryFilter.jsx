import { groupCategories, groupCategoryId } from '../services/categoryGroups';
import Icon from './Icon';

const GROUP_ICONS = {
  ao: 'shirt',
  quan: 'pants',
  vay: 'dress',
  'do-lot': 'moon',
  giay: 'shoe',
  dep: 'sandal',
  tui: 'bag',
  balo: 'backpack',
  'phu-kien': 'glasses',
};

/**
 * Lọc danh mục: bấm nhóm thì lọc cả nhóm và mở các danh mục con để chọn hẹp hơn; bấm lại mục đang
 * chọn thì bỏ. value là các mã đang lọc ("3" hoặc "3,5,8"), có thể thuộc nhiều nhóm (liên kết từ
 * trang chủ). Mã không có trong danh sách (vd đã bị xóa) vẫn báo ra, không âm thầm bỏ qua.
 */
function CategoryFilter({ resource, value, onChange }) {
  const groups = groupCategories(resource.data);
  const selected = new Set(value ? value.split(',') : []);
  const known = new Set((resource.data ?? []).map((category) => String(category.id)));
  const missing = resource.data ? [...selected].filter((id) => !known.has(id)) : [];
  const toggle = (next) => onChange(next === value ? '' : next);

  return (
    <div className="filter-group" role="group" aria-label="Danh mục">
      <p className="filter-title">Danh mục</p>
      {resource.loading && <p className="muted small">Đang tải danh mục...</p>}
      {resource.error && (
        <p className="muted small">Không tải được danh sách danh mục, thử tải lại trang.</p>
      )}
      {missing.length > 0 && (
        <p className="muted small">Đang lọc theo danh mục không còn: mã {missing.join(', ')}</p>
      )}
      <ul className="category-filter">
        {groups.map((group) => {
          const groupId = groupCategoryId(group);
          const active = group.categories.some((category) => selected.has(String(category.id)));
          return (
            <li key={group.key}>
              <button
                type="button"
                className={active ? 'category-filter-group is-active' : 'category-filter-group'}
                aria-pressed={value === groupId}
                onClick={() => toggle(groupId)}
              >
                <Icon name={GROUP_ICONS[group.key]} size={18} />
                <span>{group.name}</span>
                <Icon name="chevron" size={16} className="category-filter-arrow" />
              </button>
              {active && group.categories.length > 1 && (
                <ul className="category-filter-items">
                  {group.categories.map((category) => {
                    const id = String(category.id);
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          aria-pressed={value !== groupId && selected.has(id)}
                          onClick={() => toggle(id)}
                        >
                          {category.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CategoryFilter;
