import NamedResourceManager from '../components/NamedResourceManager';
import { brandAdminApi } from '../services/adminCatalogApi';

function BrandAdminPage() {
  return <NamedResourceManager title="Thương hiệu" noun="thương hiệu" api={brandAdminApi} />;
}

export default BrandAdminPage;
