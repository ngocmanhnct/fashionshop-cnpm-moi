import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import DetailTrigger from '../components/DetailTrigger';
import Pagination from '../components/Pagination';
import RowAction from '../components/RowAction';
import SearchForm from '../components/SearchForm';
import VoucherDetailModal from '../components/VoucherDetailModal';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { getErrorMessage } from '../services/errorMessage';
import { formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';
import { rowNumber } from '../services/paging';
import { searchVouchers, setVoucherActive } from '../services/voucherAdminApi';
import {
  describeDiscount,
  describeUsage,
  VOUCHER_STATUS_LABELS,
  voucherStatusClass,
} from '../services/voucherLabels';

/**
 * Trang quản trị /vouchers (US-22): danh sách mã kèm mức giảm, thời hạn, số lượt đã dùng và
 * tình trạng; ngừng hoặc bật lại mã. Tạo, sửa mã ở trang riêng (/vouchers/new, /vouchers/:id). Khách nhập mã ở trang thanh toán (US-21).
 */
function VoucherAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const keyword = searchParams.get('keyword') ?? '';
  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam - 1 : 0;
  const { data, lastData, error, loading, reload } = useApiData(
    JSON.stringify({ keyword, page }),
    (key) => searchVouchers(JSON.parse(key))
  );
  const result = data ?? lastData;
  const confirm = useConfirm();
  const showToast = useToast();
  const [actionError, setActionError] = useState('');

  const update = (next) => {
    const merged = { keyword, page, ...next };
    const params = {};
    if (merged.keyword) params.keyword = merged.keyword;
    if (merged.page > 0) params.page = String(merged.page + 1);
    setSearchParams(params);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    update({ keyword: new FormData(event.currentTarget).get('keyword').trim(), page: 0 });
  };

  const handleToggle = async (voucher) => {
    const active = !voucher.active;
    if (!active) {
      const accepted = await confirm({
        title: t('voucher.stopQuestion', { code: voucher.code }),
        message: t('voucher.stopNote'),
        confirmLabel: t('voucher.stop'),
        danger: true,
      });
      if (!accepted) return;
    }
    setActionError('');
    try {
      await setVoucherActive(voucher.id, active);
      showToast(
        active
          ? t('voucher.enabled', { code: voucher.code })
          : t('voucher.stopped', { code: voucher.code })
      );
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err, t('voucher.toggleError')));
    }
  };

  return (
    <div>
      <h1 className="visually-hidden">{t('voucher.vouchers')}</h1>
      <p className="muted small">{t('voucher.listNote')}</p>

      <div className="list-toolbar">
        <SearchForm onSubmit={handleSearch} onReset={() => setSearchParams({})}>
          <input
            key={keyword}
            name="keyword"
            aria-label={t('voucher.search')}
            placeholder={t('voucher.searchHint')}
            defaultValue={keyword}
          />
        </SearchForm>
        <Link to="/vouchers/new" className="btn btn-primary">
          {t('voucher.addNew')}
        </Link>
      </div>

      {actionError && (
        <p className="alert alert-error" role="alert">
          {actionError}
        </p>
      )}

      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('voucher.listError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {!result && loading && <p className="muted">{t('common.loading')}</p>}

      {result && (
        <>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th className="stt">{t('common.index')}</th>
                  <th>{t('voucher.code')}</th>
                  <th>{t('voucher.validity')}</th>
                  <th>{t('voucher.usageTitle')}</th>
                  <th>{t('voucher.statusTitle')}</th>
                  <th className="actions">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {result.content.map((v, index) => (
                  <tr key={v.id}>
                    <td className="stt">{rowNumber(result.page, index)}</td>
                    <td>
                      <DetailTrigger
                        detail={VoucherDetailModal}
                        voucher={v}
                        className="voucher-code"
                      >
                        {v.code}
                      </DetailTrigger>
                      {v.recipientsOnly && (
                        <span className="badge badge-private">{t('voucher.private')}</span>
                      )}
                      <div className="small">{describeDiscount(v)}</div>
                      {v.minOrderAmount && (
                        <div className="muted small">
                          {t('voucher.orderFrom', {
                            minOrderAmount: formatPrice(v.minOrderAmount),
                          })}
                        </div>
                      )}
                    </td>
                    <td className="small">
                      {formatDateTime(v.validFrom)}
                      <div className="muted">
                        {t('voucher.until', { validUntil: formatDateTime(v.validUntil) })}
                      </div>
                    </td>
                    <td className="small">{describeUsage(v)}</td>
                    <td>
                      <span className={voucherStatusClass(v.status)}>
                        {VOUCHER_STATUS_LABELS[v.status] ?? v.status}
                      </span>
                    </td>
                    <td className="actions">
                      <RowAction
                        icon="pencil"
                        label={t('common.edit')}
                        to={`/vouchers/${v.id}`}
                        state={{ from: pathname + search }}
                      />
                      <button
                        type="button"
                        className={v.active ? 'btn btn-danger' : 'btn btn-ghost'}
                        onClick={() => handleToggle(v)}
                      >
                        {v.active ? t('voucher.stop') : t('voucher.enable')}
                      </button>
                    </td>
                  </tr>
                ))}
                {result.content.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted">
                      {keyword ? t('voucher.noMatch') : t('voucher.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            onChange={(next) => update({ page: next })}
          />
        </>
      )}
    </div>
  );
}

export default VoucherAdminPage;
