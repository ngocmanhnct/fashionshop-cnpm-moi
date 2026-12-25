import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import ProductInfoFields from '../components/ProductInfoFields';
import RowAction from '../components/RowAction';
import VariantInputs from '../components/VariantInputs';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { getBrands, getCategories } from '../services/catalogApi';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { createProduct } from '../services/productAdminApi';
import {
  EMPTY_PRODUCT_INFO,
  toProductInfoPayload,
  variationNamesOf,
} from '../services/productForm';
import { EMPTY_VARIANT, toVariantPayload } from '../services/variantForm';

// Tên tầng có thể trùng nhau trong lúc gõ, nên khóa cột theo vị trí tầng chứ không theo tên.
const TIER_KEYS = ['tier1', 'tier2'];

function ProductCreatePage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [info, setInfo] = useState(EMPTY_PRODUCT_INFO);
  const [variants, setVariants] = useState([EMPTY_VARIANT]);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([getCategories(), getBrands()])
      .then(([c, b]) => {
        setCategories(c);
        setBrands(b);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const variationNames = variationNamesOf(info);
  const variationCount = variationNames.length;

  const updateVariantAt = (index, value) =>
    setVariants(variants.map((v, i) => (i === index ? value : v)));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await createProduct({
        ...toProductInfoPayload(info),
        variants: variants.map((v) => toVariantPayload(v, variationCount)),
      });
      showToast(t('product.created', { name: created.name }));
      navigate(`/products/${created.id}`, { replace: true });
    } catch (err) {
      const errors = getFieldErrors(err);
      setFieldErrors(errors);
      // Lỗi của biến thể có tên dạng "variants[0].price": gộp lên dòng báo lỗi chung.
      const variantErrors = Object.entries(errors)
        .filter(([field]) => field.startsWith('variants'))
        .map(([field, msg]) =>
          t('variant.errorAt', { value: Number(field.match(/\d+/)?.[0] ?? 0) + 1, msg })
        );
      setError([getErrorMessage(err), ...variantErrors].join('. '));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="visually-hidden">{t('product.add')}</h1>
      <form onSubmit={handleSubmit} noValidate className="form-wide">
        <ProductInfoFields
          info={info}
          onChange={setInfo}
          categories={categories}
          brands={brands}
          fieldErrors={fieldErrors}
        />

        <h2>{t('variant.title')}</h2>
        <p className="muted small">
          {variationCount === 0 ? t('variant.single') : t('variant.rowNote')}
        </p>
        <table className="table table-inputs">
          <thead>
            <tr>
              <th className="stt">{t('common.index')}</th>
              {variationNames.map((name, index) => (
                <th key={TIER_KEYS[index]}>{name}</th>
              ))}
              <th>{t('variant.price')}</th>
              <th>{t('product.stock')}</th>
              <th>{t('variant.skuOptional')}</th>
              <th className="actions">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {variants.map((variant, index) => (
              <tr key={index}>
                <td className="stt">{index + 1}</td>
                <VariantInputs
                  variant={variant}
                  variationCount={variationCount}
                  onChange={(value) => updateVariantAt(index, value)}
                />
                <td className="actions">
                  <RowAction
                    icon="trash"
                    label={t('variant.removeRow')}
                    danger
                    disabled={variants.length === 1}
                    onClick={() => setVariants(variants.filter((_, i) => i !== index))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={variationCount === 0}
          onClick={() => setVariants([...variants, EMPTY_VARIANT])}
        >
          {t('variant.addRow')}
        </button>

        {error && <p className="alert alert-error">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? t('common.saving') : t('product.create')}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProductCreatePage;
