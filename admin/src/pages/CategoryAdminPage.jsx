import NamedResourceManager from '../components/NamedResourceManager';
import { categoryAdminApi } from '../services/adminCatalogApi';

function CategoryAdminPage() {
  return <NamedResourceManager title="Danh mục" noun="danh mục" api={categoryAdminApi} />;
}

export default CategoryAdminPage;
