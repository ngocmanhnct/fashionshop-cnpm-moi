import { useState } from 'react';
import { useNavigate } from 'react-router';
import VoucherForm from '../components/VoucherForm';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { createVoucher } from '../services/voucherAdminApi';
import { emptyVoucherForm } from '../services/voucherForm';

/** Trang quản trị /vouchers/new (US-22): tạo mã giảm giá, xong thì về danh sách. */
function VoucherCreatePage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [initialForm] = useState(emptyVoucherForm);

  const handleSubmit = async (request) => {
    const created = await createVoucher(request);
    showToast(t('voucher.created', { code: created.code }));
    navigate('/vouchers');
  };

  return (
    <div>
      <h1 className="visually-hidden">{t('voucher.create')}</h1>
      <VoucherForm
        title={t('voucher.createTitle')}
        submitLabel={t('voucher.createShort')}
        initialForm={initialForm}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/vouchers')}
      />
    </div>
  );
}

export default VoucherCreatePage;
