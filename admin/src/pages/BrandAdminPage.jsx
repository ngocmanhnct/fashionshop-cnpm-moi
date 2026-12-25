import NamedResourceManager from '../components/NamedResourceManager';
import { t } from '../i18n';
import { brandAdminApi } from '../services/adminCatalogApi';
import { getPopularProducts } from '../services/catalogApi';

const loadProducts = (id) => getPopularProducts({ brandId: id });

function BrandAdminPage() {
  return (
    <NamedResourceManager
      title={t('catalog.brands')}
      noun={t('catalog.brandNoun')}
      api={brandAdminApi}
      loadProducts={loadProducts}
    />
  );
}

export default BrandAdminPage;
