import { useLocation, useNavigate, useParams } from 'react-router';
import VoucherForm from '../components/VoucherForm';
import { useApiData } from '../hooks/useApiData';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { getErrorMessage } from '../services/errorMessage';
import { getVoucher, updateVoucher } from '../services/voucherAdminApi';
import { voucherFormOf } from '../services/voucherForm';

/**
 * Trang quản trị /vouchers/:id (US-22): sửa điều kiện của mã. Lưu hoặc hủy thì về lại trang đã mở
 * nó (state.from, giữ từ khóa và số trang của danh sách).
 */
function VoucherEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const showToast = useToast();
  const { data: voucher, error, loading, reload } = useApiData(id, getVoucher);
  const goBack = () => navigate(state?.from ?? '/vouchers');

  if (loading) return <p className="muted">{t('voucher.loading')}</p>;
  if (error) {
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, t('voucher.loadError'))}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const handleSubmit = async (request) => {
    const saved = await updateVoucher(voucher.id, request);
    showToast(t('voucher.saved', { code: saved.code }));
    goBack();
  };

  return (
    <div>
      <h1 className="visually-hidden">{t('voucher.edit')}</h1>
      <VoucherForm
        key={voucher.id}
        title={t('voucher.editTitle', { code: voucher.code })}
        submitLabel={t('voucher.save')}
        initialForm={voucherFormOf(voucher)}
        lockCode={voucher.usedCount > 0}
        onSubmit={handleSubmit}
        onCancel={goBack}
      >
        {voucher.recipientsOnly && <p className="muted small">{t('voucher.privateNote')}</p>}
      </VoucherForm>
    </div>
  );
}

export default VoucherEditPage;
