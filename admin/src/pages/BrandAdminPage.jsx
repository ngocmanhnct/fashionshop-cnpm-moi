import NamedResourceManager from '../components/NamedResourceManager';
import { brandAdminApi } from '../services/adminCatalogApi';
import { getPopularProducts } from '../services/catalogApi';

const loadProducts = (id) => getPopularProducts({ brandId: id });

function BrandAdminPage() {
  return (
    <NamedResourceManager
      title="Thương hiệu"
      noun="thương hiệu"
      api={brandAdminApi}
      loadProducts={loadProducts}
    />
  );
}

export default BrandAdminPage;
