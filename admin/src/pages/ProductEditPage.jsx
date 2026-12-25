import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import ProductInfoFields from '../components/ProductInfoFields';
import VariantManager from '../components/VariantManager';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { getBrands, getCategories } from '../services/catalogApi';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { getProduct, updateProduct } from '../services/productAdminApi';
import { toProductInfoForm, toProductInfoPayload, variationNamesOf } from '../services/productForm';

function ProductEditPage() {
  const { id } = useParams();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [product, setProduct] = useState(null);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const showToast = useToast();
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([getCategories(), getBrands()])
      .then(([c, b]) => {
        setCategories(c);
        setBrands(b);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const loadProduct = useCallback(() => {
    getProduct(id)
      .then((p) => {
        setProduct(p);
        // Tải lại sau khi sửa biến thể: giữ phần thông tin đang gõ mà chưa lưu.
        setInfo((current) => current ?? toProductInfoForm(p));
      })
      .catch((err) => setError(getErrorMessage(err, t('product.loadError'))));
  }, [id]);

  useEffect(loadProduct, [loadProduct]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      const updated = await updateProduct(id, toProductInfoPayload(info));
      setProduct(updated);
      setInfo(toProductInfoForm(updated));
      showToast(t('product.saved'));
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  };

  if (!product || !info) {
    return error ? (
      <p className="alert alert-error">{error}</p>
    ) : (
      <p className="muted">{t('common.loading')}</p>
    );
  }

  const deleted = product.deletedAt !== null;
  const variationNames = variationNamesOf(product);

  return (
    <div>
      <h1 className="visually-hidden">{product.name}</h1>
      {deleted && <p className="alert alert-warning">{t('product.readOnly')}</p>}

      <form onSubmit={handleSubmit} noValidate className="form-wide">
        <ProductInfoFields
          info={info}
          onChange={setInfo}
          categories={categories}
          brands={brands}
          fieldErrors={fieldErrors}
          disabled={deleted}
          fixedVariationCount={variationNames.length}
        />
        {error && <p className="alert alert-error">{error}</p>}
        {!deleted && (
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? t('common.saving') : t('product.save')}
            </button>
          </div>
        )}
      </form>

      <VariantManager
        productId={product.id}
        variationNames={variationNames}
        variants={product.variants}
        readOnly={deleted}
        onChanged={loadProduct}
      />
    </div>
  );
}

export default ProductEditPage;
