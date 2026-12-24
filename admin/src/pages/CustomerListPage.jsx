import { Link, useSearchParams } from 'react-router';
import CustomerDetailModal from '../components/CustomerDetailModal';
import DetailTrigger from '../components/DetailTrigger';
import Pagination from '../components/Pagination';
import SegmentBadge from '../components/SegmentBadge';
import { useApiData } from '../hooks/useApiData';
import { getSegments, searchCustomers, UNSEGMENTED } from '../services/customerAdminApi';
import { getErrorMessage } from '../services/errorMessage';
import { formatDateTime } from '../services/orderLabels';
import { rowNumber } from '../services/paging';

/** Đọc bộ lọc từ URL (?keyword=&segment=&page=, page đếm từ 1) để F5 vẫn giữ bộ lọc. */
function readFilters(searchParams) {
  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  return {
    keyword: searchParams.get('keyword') ?? '',
    segment: searchParams.get('segment') ?? '',
    page: Number.isInteger(pageParam) && pageParam > 0 ? pageParam - 1 : 0,
  };
}

/** Trang quản trị /customers (US-18): danh sách khách, tìm theo tên/email, lọc theo nhóm. */
function CustomerListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const { data, lastData, error, loading, reload } = useApiData(JSON.stringify(filters), (key) =>
    searchCustomers(JSON.parse(key))
  );
  const { data: overview } = useApiData('segments', getSegments);
  const result = data ?? lastData;

  const update = (next) => {
    const merged = { ...filters, ...next };
    const params = {};
    if (merged.keyword) params.keyword = merged.keyword;
    if (merged.segment) params.segment = merged.segment;
    if (merged.page > 0) params.page = String(merged.page + 1);
    setSearchParams(params);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update({ keyword: form.get('keyword').trim(), segment: form.get('segment'), page: 0 });
  };

  const segments = overview?.segments ?? [];

  return (
    <div>
      <h1 className="visually-hidden">Khách hàng</h1>

      <div className="list-toolbar">
        <form className="inline-form" onSubmit={handleSearch}>
          <input
            key={filters.keyword}
            name="keyword"
            aria-label="Tìm khách theo tên hoặc email"
            placeholder="Tên hoặc email"
            defaultValue={filters.keyword}
          />
          {/* Đổi key khi tải xong danh sách nhóm để ô chọn nhận đúng nhóm đang ở trên URL. */}
          <select
            key={`segment-${filters.segment}-${segments.length}`}
            name="segment"
            aria-label="Lọc theo nhóm khách"
            defaultValue={filters.segment}
          >
            <option value="">Tất cả nhóm</option>
            {segments.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
            <option value={UNSEGMENTED}>Chưa phân nhóm</option>
          </select>
          <button type="submit" className="btn btn-ghost">
            Tìm kiếm
          </button>
        </form>
        <Link to="/segments" className="btn btn-ghost">
          Xem phân nhóm
        </Link>
      </div>

      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, 'Không tải được danh sách khách hàng')}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Thử lại
          </button>
        </div>
      )}
      {!result && loading && <p className="muted">Đang tải...</p>}

      {result && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th className="stt">STT</th>
                <th>Khách hàng</th>
                <th>Ngày đăng ký</th>
                <th>Số đơn đã đặt</th>
                <th>Nhóm</th>
              </tr>
            </thead>
            <tbody>
              {result.content.map((c, index) => (
                <tr key={c.id}>
                  <td className="stt">{rowNumber(result.page, index)}</td>
                  <td>
                    <DetailTrigger detail={CustomerDetailModal} id={c.id}>
                      {c.fullName}
                    </DetailTrigger>
                    <div className="muted small">{c.email}</div>
                  </td>
                  <td>{formatDateTime(c.createdAt)}</td>
                  <td>{c.orderCount}</td>
                  <td>
                    <SegmentBadge segment={c.segment} />
                  </td>
                </tr>
              ))}
              {result.content.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">
                    Không có khách hàng nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            onChange={(page) => update({ page })}
          />
        </>
      )}
    </div>
  );
}

export default CustomerListPage;
