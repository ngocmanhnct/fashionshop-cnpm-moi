import NamedResourceManager from '../components/NamedResourceManager';
import { categoryAdminApi } from '../services/adminCatalogApi';
import { getPopularProducts } from '../services/catalogApi';

const loadProducts = (id) => getPopularProducts({ categoryId: id });

function CategoryAdminPage() {
  return (
    <NamedResourceManager
      title="Danh mục"
      noun="danh mục"
      api={categoryAdminApi}
      loadProducts={loadProducts}
    />
  );
}

export default CategoryAdminPage;
