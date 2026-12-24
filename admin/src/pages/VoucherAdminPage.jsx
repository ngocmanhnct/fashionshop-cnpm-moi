import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import DetailTrigger from '../components/DetailTrigger';
import Pagination from '../components/Pagination';
import RowAction from '../components/RowAction';
import VoucherDetailModal from '../components/VoucherDetailModal';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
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
        title: `Ngừng áp dụng mã ${voucher.code}?`,
        message: 'Đơn đã đặt không đổi.',
        confirmLabel: 'Ngừng',
        danger: true,
      });
      if (!accepted) return;
    }
    setActionError('');
    try {
      await setVoucherActive(voucher.id, active);
      showToast(active ? `Đã bật lại mã ${voucher.code}` : `Đã ngừng mã ${voucher.code}`);
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Không đổi được tình trạng mã'));
    }
  };

  return (
    <div>
      <h1 className="visually-hidden">Mã giảm giá</h1>
      <p className="muted small">
        Thời hạn tính theo giờ Việt Nam. Khách nhập mã ở bước thanh toán; đơn bị hủy thì mã được trả
        lại lượt dùng.
      </p>

      <div className="list-toolbar">
        <form className="inline-form" onSubmit={handleSearch}>
          <input
            key={keyword}
            name="keyword"
            aria-label="Tìm mã giảm giá"
            placeholder="Tìm theo mã"
            defaultValue={keyword}
          />
          <button type="submit" className="btn btn-ghost">
            Tìm kiếm
          </button>
        </form>
        <Link to="/vouchers/new" className="btn btn-primary">
          + Tạo mã mới
        </Link>
      </div>

      {actionError && (
        <p className="alert alert-error" role="alert">
          {actionError}
        </p>
      )}

      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, 'Không tải được danh sách mã')}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Thử lại
          </button>
        </div>
      )}
      {!result && loading && <p className="muted">Đang tải...</p>}

      {result && (
        <>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th className="stt">STT</th>
                  <th>Mã</th>
                  <th>Thời hạn</th>
                  <th>Lượt dùng</th>
                  <th>Tình trạng</th>
                  <th className="actions">Thao tác</th>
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
                      {v.recipientsOnly && <span className="badge badge-private">Tặng riêng</span>}
                      <div className="small">{describeDiscount(v)}</div>
                      {v.minOrderAmount && (
                        <div className="muted small">Đơn từ {formatPrice(v.minOrderAmount)}</div>
                      )}
                    </td>
                    <td className="small">
                      {formatDateTime(v.validFrom)}
                      <div className="muted">đến {formatDateTime(v.validUntil)}</div>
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
                        label="Sửa"
                        to={`/vouchers/${v.id}`}
                        state={{ from: pathname + search }}
                      />
                      <button
                        type="button"
                        className={v.active ? 'btn btn-danger' : 'btn btn-ghost'}
                        onClick={() => handleToggle(v)}
                      >
                        {v.active ? 'Ngừng' : 'Bật lại'}
                      </button>
                    </td>
                  </tr>
                ))}
                {result.content.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted">
                      {keyword ? 'Không có mã nào khớp.' : 'Chưa có mã giảm giá nào.'}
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
