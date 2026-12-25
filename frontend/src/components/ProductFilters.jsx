import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useApiData } from '../hooks/useApiData';
import { getBrands, getCategories } from '../services/catalogApi';
import { RATING_OPTIONS, countActiveFilters, productsPath } from '../services/productQuery';
import CategoryFilter from './CategoryFilter';
import Icon from './Icon';
import PriceRangeForm from './PriceRangeForm';

/**
 * Bảng lọc của trang danh sách sản phẩm (US-01): danh mục, thương hiệu, khoảng giá, đánh giá. Mỗi
 * thay đổi gọi onChange(changes) đúng 1 lần; trang tự về trang 1. Màn hình hẹp thì bảng thu gọn sau
 * nút "Bộ lọc" để danh sách sản phẩm hiện ngay dưới.
 */
function ProductFilters({ criteria, onChange }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const activeCount = countActiveFilters(criteria);
  const categories = useApiData('all', getCategories);
  const brands = useApiData('all', getBrands);
  const toggleRef = useRef(null);

  // Trên màn hình hẹp kết quả nằm dưới bảng lọc: áp dụng xong thì thu gọn bảng để thấy ngay kết
  // quả, đưa focus về nút "Bộ lọc" thay vì để mất theo ô vừa bị ẩn.
  const apply = (changes) => {
    onChange(changes);
    if (open) {
      setOpen(false);
      toggleRef.current?.focus();
    }
  };

  return (
    <div className="filters">
      <p className="filters-heading">
        <Icon name="filter" size={18} />
        Bộ lọc sản phẩm
      </p>
      <button
        ref={toggleRef}
        type="button"
        className="btn btn-ghost filters-toggle"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen(!open)}
      >
        <Icon name="filter" size={18} />
        {activeCount > 0 ? `Bộ lọc (${activeCount})` : 'Bộ lọc'}
      </button>

      <div id={bodyId} className={open ? 'filters-body is-open' : 'filters-body'}>
        <CategoryFilter
          resource={categories}
          value={criteria.categoryId}
          onChange={(categoryId) => apply({ categoryId })}
        />
        <BrandSelect
          resource={brands}
          value={criteria.brandId}
          onChange={(brandId) => apply({ brandId })}
        />
        <PriceRangeForm
          key={`${criteria.minPrice ?? ''}-${criteria.maxPrice ?? ''}`}
          minPrice={criteria.minPrice}
          maxPrice={criteria.maxPrice}
          onApply={(minPrice, maxPrice) => apply({ minPrice, maxPrice })}
        />
        <RatingFilter value={criteria.minRating} onChange={(minRating) => apply({ minRating })} />
        {activeCount > 0 && (
          <Link
            to={productsPath({ keyword: criteria.keyword, sort: criteria.sort })}
            className="btn btn-ghost btn-block"
            onClick={() => setOpen(false)}
          >
            Xóa bộ lọc
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Ô chọn thương hiệu. Tải danh sách lỗi thì chỉ còn "Tất cả" kèm 1 dòng báo lỗi. Mã trên URL không
 * có trong danh sách (vd đã bị xóa) vẫn hiện là đang chọn, không âm thầm hiện "Tất cả" trong khi bộ
 * lọc vẫn đang áp dụng.
 */
function BrandSelect({ resource, value, onChange }) {
  const items = resource.data ?? [];
  const missing = value !== '' && !items.some((item) => String(item.id) === value);
  return (
    <label className="filter-group">
      <span className="filter-title">Thương hiệu</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Tất cả</option>
        {missing && (
          <option value={value}>{resource.loading ? 'Đang tải...' : `Mã ${value}`}</option>
        )}
        {items.map((item) => (
          <option key={item.id} value={String(item.id)}>
            {item.name}
          </option>
        ))}
      </select>
      {resource.error && (
        <span className="muted small">
          Không tải được danh sách thương hiệu, thử tải lại trang.
        </span>
      )}
    </label>
  );
}

/** Mức đánh giá thấp nhất, mỗi mức 1 hàng sao. */
function RatingFilter({ value, onChange }) {
  return (
    <fieldset className="filter-group">
      <legend className="filter-title">Đánh giá</legend>
      <div className="rating-filter">
        {RATING_OPTIONS.map((o) => (
          <label key={o.value || 'all'}>
            <input
              type="radio"
              name="minRating"
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.value && (
              <span className="rating-filter-stars" aria-hidden="true">
                {'★'.repeat(Number(o.value))}
                <span>{'★'.repeat(5 - Number(o.value))}</span>
              </span>
            )}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default ProductFilters;
