import { cloneElement, useState } from 'react';
import { t } from '../i18n';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { voucherRequestOf } from '../services/voucherForm';

/**
 * Biểu mẫu điều kiện của một mã giảm giá, dùng chung cho trang quản trị mã (tạo, sửa) và chiến
 * dịch tặng mã theo nhóm khách (US-24).
 *
 * - initialForm: giá trị ban đầu các ô (services/voucherForm.js).
 * - lockCode: mã đã có người dùng thì không đổi được chuỗi mã.
 * - onSubmit(request): gửi lên API, trả về Promise; lỗi validate của backend (kể cả dạng
 *   "voucher.code" khi mã nằm trong yêu cầu lớn hơn) hiện ngay dưới ô.
 * - children: phần giới thiệu hiện dưới tiêu đề (vd số khách được tặng).
 */
function VoucherForm({
  title,
  submitLabel,
  initialForm,
  lockCode = false,
  onSubmit,
  onCancel,
  children,
}) {
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const percent = form.discountType === 'PERCENT';
  const locked = lockCode;

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      await onSubmit(voucherRequestOf(form));
    } catch (err) {
      const errors = Object.entries(getFieldErrors(err)).map(([name, message]) => [
        name.replace(/^voucher\./, ''),
        message,
      ]);
      setFieldErrors(Object.fromEntries(errors));
      setError(getErrorMessage(err, t('voucher.saveError')));
      setSaving(false);
    }
  };

  const field = (name, label, input, note) => {
    const id = `voucher-${name}`;
    return (
      <div className="field">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {cloneElement(input, { id, 'aria-describedby': note ? `${id}-note` : undefined })}
        {note && (
          <span id={`${id}-note`} className="muted small">
            {note}
          </span>
        )}
        {fieldErrors[name] && <span className="field-error">{fieldErrors[name]}</span>}
      </div>
    );
  };

  return (
    <form className="admin-panel voucher-editor" onSubmit={handleSubmit}>
      <h2>{title}</h2>
      {children}
      <div className="field-row">
        {field(
          'code',
          t('voucher.code'),
          <input
            value={form.code}
            onChange={set('code')}
            maxLength={50}
            required
            disabled={locked}
            placeholder={t('voucher.codeExample')}
            className="voucher-code-input"
          />,
          locked ? t('voucher.codeLocked') : t('voucher.codeRule')
        )}
        {field(
          'discountType',
          t('voucher.type'),
          <select value={form.discountType} onChange={set('discountType')}>
            <option value="PERCENT">{t('voucher.typePercent')}</option>
            <option value="FIXED">{t('voucher.typeFixed')}</option>
          </select>
        )}
      </div>
      <div className="field-row">
        {field(
          'discountValue',
          percent ? t('voucher.percentValue') : t('voucher.fixedValue'),
          <input
            type="number"
            min={1}
            max={percent ? 100 : undefined}
            value={form.discountValue}
            onChange={set('discountValue')}
            required
          />
        )}
        {percent &&
          field(
            'maxDiscountAmount',
            t('voucher.maxDiscount'),
            <input
              type="number"
              min={1}
              value={form.maxDiscountAmount}
              onChange={set('maxDiscountAmount')}
            />,
            t('voucher.emptyUnlimited')
          )}
        {field(
          'minOrderAmount',
          t('voucher.minOrderValue'),
          <input
            type="number"
            min={0}
            value={form.minOrderAmount}
            onChange={set('minOrderAmount')}
          />,
          t('voucher.minOrderNote')
        )}
      </div>
      <div className="field-row">
        {field(
          'validFrom',
          t('voucher.validFrom'),
          <input
            type="datetime-local"
            value={form.validFrom}
            onChange={set('validFrom')}
            required
          />
        )}
        {field(
          'validUntil',
          t('voucher.validUntil'),
          <input
            type="datetime-local"
            value={form.validUntil}
            onChange={set('validUntil')}
            required
          />
        )}
      </div>
      <div className="field-row">
        {field(
          'usageLimitTotal',
          t('voucher.usageLimit'),
          <input
            type="number"
            min={1}
            value={form.usageLimitTotal}
            onChange={set('usageLimitTotal')}
          />,
          t('voucher.emptyUnlimited')
        )}
        {field(
          'usageLimitPerAccount',
          t('voucher.usagePerCustomer'),
          <input
            type="number"
            min={1}
            value={form.usageLimitPerAccount}
            onChange={set('usageLimitPerAccount')}
          />,
          t('voucher.emptyUnlimited')
        )}
      </div>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? t('common.saving') : submitLabel}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}

export default VoucherForm;
