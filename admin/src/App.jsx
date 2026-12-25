import { useTranslation } from 'react-i18next';
import { Route, Routes } from 'react-router';
import AdminLayout from './components/AdminLayout';
import Layout from './components/Layout';
import RequireAdmin from './components/RequireAdmin';
import BrandAdminPage from './pages/BrandAdminPage';
import CategoryAdminPage from './pages/CategoryAdminPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import CustomerListPage from './pages/CustomerListPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import OrderAdminDetailPage from './pages/OrderAdminDetailPage';
import OrderListPage from './pages/OrderListPage';
import ProductCreatePage from './pages/ProductCreatePage';
import ProductEditPage from './pages/ProductEditPage';
import ProductListPage from './pages/ProductListPage';
import ProfilePage from './pages/ProfilePage';
import RecommendationStatsPage from './pages/RecommendationStatsPage';
import SegmentDetailPage from './pages/SegmentDetailPage';
import SegmentPage from './pages/SegmentPage';
import VoucherAdminPage from './pages/VoucherAdminPage';
import VoucherCreatePage from './pages/VoucherCreatePage';
import VoucherEditPage from './pages/VoucherEditPage';

function App() {
  // Đổi ngôn ngữ thì vẽ lại từ đây xuống: mọi trang gọi t() lúc vẽ nên hiện chữ mới, ô đang gõ giữ nguyên.
  useTranslation();
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route
        element={
          <RequireAdmin>
            <Layout />
          </RequireAdmin>
        }
      >
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductListPage />} />
          <Route path="products/new" element={<ProductCreatePage />} />
          <Route path="products/:id" element={<ProductEditPage />} />
          <Route path="categories" element={<CategoryAdminPage />} />
          <Route path="brands" element={<BrandAdminPage />} />
          <Route path="orders" element={<OrderListPage />} />
          <Route path="orders/:id" element={<OrderAdminDetailPage />} />
          <Route path="customers" element={<CustomerListPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="segments" element={<SegmentPage />} />
          <Route path="segments/:code" element={<SegmentDetailPage />} />
          <Route path="vouchers" element={<VoucherAdminPage />} />
          <Route path="vouchers/new" element={<VoucherCreatePage />} />
          <Route path="vouchers/:id" element={<VoucherEditPage />} />
          <Route path="recommendations" element={<RecommendationStatsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
