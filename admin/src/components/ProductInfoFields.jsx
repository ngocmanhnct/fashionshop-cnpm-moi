import { t } from '../i18n';
import FormField from './FormField';

/**
 * Ô nhập thông tin chung của sản phẩm và tên các tầng phân loại (tối đa 2, BR-05), dùng cho cả
 * trang thêm và trang sửa. Trang sửa truyền fixedVariationCount: chỉ đổi được tên tầng, không đổi
 * được số tầng (backend chặn), nên chỉ hiện ô cho các tầng đang có.
 */
function ProductInfoFields({
  info,
  onChange,
  categories,
  brands,
  fieldErrors,
  disabled,
  fixedVariationCount,
}) {
  const update = (field) => (e) => onChange({ ...info, [field]: e.target.value });
  return (
    <>
      <FormField label={t('product.name')} error={fieldErrors.name}>
        <input value={info.name} onChange={update('name')} maxLength={255} disabled={disabled} />
      </FormField>
      <div className="field-row">
        <FormField label={t('product.category')} error={fieldErrors.categoryId}>
          <select value={info.categoryId} onChange={update('categoryId')} disabled={disabled}>
            <option value="">{t('product.chooseCategory')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label={t('product.brandOptional')} error={fieldErrors.brandId}>
          <select value={info.brandId} onChange={update('brandId')} disabled={disabled}>
            <option value="">{t('product.noBrand')}</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <VariationNameFields
        info={info}
        update={update}
        fieldErrors={fieldErrors}
        disabled={disabled}
        fixedCount={fixedVariationCount}
      />
      <FormField label={t('product.description')} error={fieldErrors.description}>
        <textarea
          rows={4}
          value={info.description}
          onChange={update('description')}
          disabled={disabled}
        />
      </FormField>
      <FormField label={t('product.imageUrls')}>
        <textarea
          rows={3}
          value={info.imageUrls}
          onChange={update('imageUrls')}
          placeholder="https://..."
          disabled={disabled}
        />
      </FormField>
    </>
  );
}

function VariationNameFields({ info, update, fieldErrors, disabled, fixedCount }) {
  if (fixedCount === 0) {
    return <p className="muted small">{t('product.noVariations')}</p>;
  }
  const tiers = [
    {
      field: 'variationName1',
      label: t('product.variationName1'),
      placeholder: t('product.variationExample1'),
    },
    {
      field: 'variationName2',
      label: t('product.variationName2'),
      placeholder: t('product.variationExample2'),
    },
  ].slice(0, fixedCount ?? 2);
  return (
    <>
      <div className="field-row">
        {tiers.map((tier) => (
          <FormField
            key={tier.field}
            label={
              fixedCount === undefined ? t('common.optional', { label: tier.label }) : tier.label
            }
            error={fieldErrors[tier.field]}
          >
            <input
              value={info[tier.field]}
              onChange={update(tier.field)}
              placeholder={tier.placeholder}
              maxLength={50}
              disabled={disabled}
            />
          </FormField>
        ))}
      </div>
      {fixedCount === undefined && <p className="muted small">{t('product.variationNote')}</p>}
    </>
  );
}

export default ProductInfoFields;
