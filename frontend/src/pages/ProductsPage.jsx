import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import EmptyState from '../components/EmptyState';
import GiftBox from '../components/GiftBox';
import Icon from '../components/Icon';
import PageNumbers from '../components/PageNumbers';
import ProductFilters from '../components/ProductFilters';
import ProductGrid from '../components/ProductGrid';
import ProductSuggestions from '../components/ProductSuggestions';
import ShopBanner from '../components/ShopBanner';
import SortMenu from '../components/SortMenu';
import { useApiData } from '../hooks/useApiData';
import { getErrorMessage } from '../services/errorMessage';
import { formatNumber } from '../services/format';
import {
  PAGE_SIZE,
  countActiveFilters,
  loadProductPage,
  parseProductQuery,
  productsPath,
  toSearchParams,
} from '../services/productQuery';

/**
 * Trang danh sách sản phẩm /products (US-01, US-02): tìm theo từ khóa, lọc, sắp xếp, phân trang.
 * URL là nơi lưu điều kiện lọc: chia sẻ hay tải lại trang vẫn giữ nguyên kết quả. Mỗi thay đổi
 * bộ lọc là 1 lần setSearchParams và luôn về trang 1.
 */
function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const criteria = parseProductQuery(searchParams);
  const requestKey = toSearchParams(criteria).toString();
  const result = useApiData(requestKey, loadProductPage);
  const resultsRef = useRef(null);

  const applyFilters = (changes) => {
    setSearchParams(toSearchParams({ ...criteria, ...changes, page: 0 }));
  };

  const goToPage = (page) => {
    setSearchParams(toSearchParams({ ...criteria, page }));
    // Nút chuyển trang nằm cuối danh sách: cuộn lên đầu kết quả nếu đầu kết quả đã khuất.
    const results = resultsRef.current;
    if (results && results.getBoundingClientRect().top < 0) {
      results.scrollIntoView();
    }
  };

  return (
    <div className="shop">
      <ShopBanner
        keyword={criteria.keyword}
        onStart={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' })}
      />
      <aside className="shop-aside" aria-label="Bộ lọc sản phẩm">
        <ProductFilters criteria={criteria} onChange={applyFilters} />
        <OffersCard />
      </aside>
      <section
        className="shop-results"
        ref={resultsRef}
        aria-label="Danh sách sản phẩm"
        aria-busy={result.loading}
      >
        <ResultsToolbar
          shown={result.error ? null : shownPage(result)}
          sort={criteria.sort}
          onSortChange={(sort) => applyFilters({ sort })}
        />
        <ProductResults criteria={criteria} result={result} onPageChange={goToPage} />
      </section>
    </div>
  );
}

/** Trang kết quả đang hiện: trong lúc tải điều kiện mới thì là trang cũ nếu trang cũ có sản phẩm. */
function shownPage({ data, loading, lastData }) {
  return loading && lastData?.content?.length > 0 ? lastData : data;
}

/** Khối mời xem mã giảm giá được tặng, dưới bảng lọc; chỉ có trên màn hình rộng. */
function OffersCard() {
  return (
    <div className="shop-offers">
      <GiftBox />
      <p>
        <strong>Ưu đãi hấp dẫn</strong>
        Dành riêng cho bạn!
      </p>
      <Link to="/offers" className="btn btn-primary">
        Xem ngay
        <Icon name="arrow" size={18} />
      </Link>
    </div>
  );
}

/** Thanh trên danh sách: đang hiện sản phẩm thứ mấy trong tổng số, lối vào khảo sát (US-23), ô sắp xếp. */
function ResultsToolbar({ shown, sort, onSortChange }) {
  const first = shown ? shown.page * PAGE_SIZE + 1 : 0;
  return (
    <div className="shop-toolbar">
      <p>
        {shown?.content.length > 0 &&
          `Hiển thị ${formatNumber(first)}–${formatNumber(first + shown.content.length - 1)} trong ${formatNumber(shown.totalElements)} sản phẩm`}
      </p>
      <Link to="/survey" className="shop-survey">
        <Icon name="star" size={16} />
        Khảo sát sở thích
      </Link>
      <SortMenu value={sort} onChange={onSortChange} />
    </div>
  );
}

/**
 * Kết quả của trang danh sách. Trong lúc tải trang hoặc bộ lọc mới, danh sách cũ vẫn hiện (mờ đi)
 * thay vì biến mất rồi hiện lại.
 */
function ProductResults({ criteria, result, onPageChange }) {
  const { error, loading, reload } = result;
  if (error) {
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error)}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          Thử lại
        </button>
      </div>
    );
  }
  const shown = shownPage(result);
  if (!shown) {
    return <p className="muted">Đang tải sản phẩm...</p>;
  }
  if (shown.totalElements === 0) {
    return <EmptyResult criteria={criteria} />;
  }
  if (shown.content.length === 0) {
    return (
      <p className="alert alert-warning">
        Trang này không có sản phẩm nào.{' '}
        <Link to={productsPath({ ...criteria, page: 0 })}>Về trang đầu</Link>
      </p>
    );
  }
  return (
    <div className={loading ? 'results is-loading' : 'results'}>
      <ProductGrid products={shown.content} />
      <PageNumbers page={shown.page} totalPages={shown.totalPages} onChange={onPageChange} />
    </div>
  );
}

/**
 * Không có kết quả (US-02): báo rõ, cho cách thoát (bỏ bộ lọc nhưng giữ từ khóa, hoặc xem tất cả
 * sản phẩm) và gợi ý vài sản phẩm liên quan tới từ khóa.
 */
function EmptyResult({ criteria }) {
  const hasFilters = countActiveFilters(criteria) > 0;
  return (
    <>
      <EmptyState icon="search">
        <h2>
          Không tìm thấy kết quả
          {criteria.keyword ? ` cho “${criteria.keyword}”` : ''}
        </h2>
        <p className="muted">
          {hasFilters
            ? 'Thử bỏ bớt bộ lọc hoặc tìm bằng từ khóa khác.'
            : 'Thử tìm bằng từ khóa khác hoặc ngắn hơn.'}
        </p>
        {hasFilters && (
          <Link
            to={productsPath({ keyword: criteria.keyword, sort: criteria.sort })}
            className="btn btn-primary"
          >
            Xóa bộ lọc
          </Link>
        )}
        {!hasFilters && criteria.keyword !== '' && (
          <Link to="/products" className="btn btn-primary">
            Xem tất cả sản phẩm
          </Link>
        )}
      </EmptyState>
      <ProductSuggestions keyword={criteria.keyword} />
    </>
  );
}

export default ProductsPage;
