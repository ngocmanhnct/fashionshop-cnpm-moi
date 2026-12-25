import NamedResourceManager from '../components/NamedResourceManager';
import { t } from '../i18n';
import { categoryAdminApi } from '../services/adminCatalogApi';
import { getPopularProducts } from '../services/catalogApi';

const loadProducts = (id) => getPopularProducts({ categoryId: id });

function CategoryAdminPage() {
  return (
    <NamedResourceManager
      title={t('catalog.categories')}
      noun={t('catalog.categoryNoun')}
      api={categoryAdminApi}
      loadProducts={loadProducts}
    />
  );
}

export default CategoryAdminPage;
