import { useId, useRef, useState } from 'react';
import { t } from '../i18n';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { EMPTY_VARIANT, toVariantForm, toVariantPayload } from '../services/variantForm';
import FormField from './FormField';
import Modal from './Modal';

/**
 * Hộp thoại thêm (không có variant) hoặc sửa 1 biến thể. Mỗi tầng phân loại (variationNames) là một
 * ô. onSubmit(payload) lỗi thì hộp vẫn mở và hiện lỗi dưới ô.
 */
function VariantDialog({ variant, variationNames, onSubmit, onClose }) {
  const titleId = useId();
  const firstRef = useRef(null);
  const [form, setForm] = useState(variant ? toVariantForm(variant) : EMPTY_VARIANT);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fields = [
    ...variationNames.map((label, index) => ({
      name: `option${index + 1}Value`,
      label,
      input: { maxLength: 100 },
    })),
    { name: 'price', label: t('variant.price'), input: { type: 'number', min: 1 } },
    { name: 'stock', label: t('product.stock'), input: { type: 'number', min: 0 } },
    { name: 'skuCode', label: t('variant.skuOptional'), input: { maxLength: 50 } },
  ];

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      await onSubmit(toVariantPayload(form, variationNames.length));
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
      setSaving(false);
    }
  };

  return (
    <Modal
      className="variant-dialog"
      aria-labelledby={titleId}
      initialFocusRef={firstRef}
      onClose={onClose}
    >
      <h2 id={titleId}>{variant ? t('variant.edit') : t('variant.add')}</h2>
      <form onSubmit={handleSubmit} noValidate>
        {fields.map(({ name, label, input }, index) => (
          <FormField key={name} label={label} error={fieldErrors[name]}>
            <input
              {...input}
              ref={index === 0 ? firstRef : undefined}
              value={form[name]}
              onChange={(event) => setForm({ ...form, [name]: event.target.value })}
            />
          </FormField>
        ))}
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        <div className="confirm-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {variant ? t('common.save') : t('common.add')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default VariantDialog;
