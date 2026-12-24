import { useState } from 'react';
import { useNavigate } from 'react-router';
import VoucherForm from '../components/VoucherForm';
import { useToast } from '../hooks/useToast';
import { createVoucher } from '../services/voucherAdminApi';
import { emptyVoucherForm } from '../services/voucherForm';

/** Trang quản trị /vouchers/new (US-22): tạo mã giảm giá, xong thì về danh sách. */
function VoucherCreatePage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [initialForm] = useState(emptyVoucherForm);

  const handleSubmit = async (request) => {
    const created = await createVoucher(request);
    showToast(`Đã tạo mã ${created.code}`);
    navigate('/vouchers');
  };

  return (
    <div>
      <h1 className="visually-hidden">Tạo mã giảm giá</h1>
      <VoucherForm
        title="Tạo mã mới"
        submitLabel="Tạo mã"
        initialForm={initialForm}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/vouchers')}
      />
    </div>
  );
}

export default VoucherCreatePage;
