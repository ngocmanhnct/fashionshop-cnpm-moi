import { Link, useSearchParams } from 'react-router';
import Avatar from '../components/Avatar';
import CustomerDetailModal from '../components/CustomerDetailModal';
import DetailTrigger from '../components/DetailTrigger';
import Pagination from '../components/Pagination';
import SearchForm from '../components/SearchForm';
import SearchSelect from '../components/SearchSelect';
import SegmentBadge from '../components/SegmentBadge';
import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { getSegments, searchCustomers, UNSEGMENTED } from '../services/customerAdminApi';
import { segmentText } from '../services/customerLabels';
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
      <h1 className="visually-hidden">{t('customer.customers')}</h1>

      <div className="list-toolbar">
        <SearchForm onSubmit={handleSearch} onReset={() => setSearchParams({})}>
          <input
            key={filters.keyword}
            name="keyword"
            aria-label={t('customer.search')}
            placeholder={t('customer.searchHint')}
            defaultValue={filters.keyword}
          />
          <SearchSelect
            key={`segment-${filters.segment}`}
            name="segment"
            label={t('customer.filterSegment')}
            allLabel={t('customer.allSegments')}
            options={[
              ...segments.map((s) => ({ id: s.code, name: segmentText(s.code, 'name', s.name) })),
              { id: UNSEGMENTED, name: t('customer.unsegmented') },
            ]}
            defaultValue={filters.segment}
            searchable={false}
          />
        </SearchForm>
        <Link to="/segments" className="btn btn-ghost">
          {t('customer.viewSegments')}
        </Link>
      </div>

      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('customer.listError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {!result && loading && <p className="muted">{t('common.loading')}</p>}

      {result && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th className="stt">{t('common.index')}</th>
                <th>{t('customer.customer')}</th>
                <th>{t('customer.registered')}</th>
                <th>{t('customer.orderCount')}</th>
                <th>{t('customer.segment')}</th>
              </tr>
            </thead>
            <tbody>
              {result.content.map((c, index) => (
                <tr key={c.id}>
                  <td className="stt">{rowNumber(result.page, index)}</td>
                  <td>
                    <div className="customer-who">
                      <Avatar name={c.fullName} url={c.avatarUrl} />
                      <div>
                        <DetailTrigger detail={CustomerDetailModal} id={c.id}>
                          {c.fullName}
                        </DetailTrigger>
                        <div className="muted small">{c.email}</div>
                      </div>
                    </div>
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
                    {t('customer.empty')}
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
