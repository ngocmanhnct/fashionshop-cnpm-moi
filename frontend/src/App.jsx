import { Route, Routes } from 'react-router';
import AccountLayout from './components/AccountLayout';
import AuthLayout from './components/AuthLayout';
import Layout from './components/Layout';
import RequireLogin from './components/RequireLogin';
import AddressesPage from './pages/AddressesPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import HealthCheckPage from './pages/HealthCheckPage';
import HomePage from './pages/HomePage';
import InvoicePage from './pages/InvoicePage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import OffersPage from './pages/OffersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import OrdersPage from './pages/OrdersPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ProductsPage from './pages/ProductsPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SurveyPage from './pages/SurveyPage';
import VnPayReturnPage from './pages/VnPayReturnPage';
import WishlistPage from './pages/WishlistPage';

function App() {
  return (
    <Routes>
      {/* Chiếm trọn màn hình, không có đầu trang và chân trang nên nằm ngoài Layout */}
      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>
      {/* Ngoài Layout: in ra chỉ có tờ hóa đơn */}
      <Route
        path="orders/:id/invoice"
        element={
          <RequireLogin>
            <InvoicePage />
          </RequireLogin>
        }
      />
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:id" element={<ProductDetailPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route
          path="checkout"
          element={
            <RequireLogin>
              <CheckoutPage />
            </RequireLogin>
          }
        />
        <Route element={<AccountLayout />}>
          <Route
            path="orders"
            element={
              <RequireLogin>
                <OrdersPage />
              </RequireLogin>
            }
          />
          <Route
            path="orders/:id"
            element={
              <RequireLogin>
                <OrderDetailPage />
              </RequireLogin>
            }
          />
          <Route
            path="addresses"
            element={
              <RequireLogin>
                <AddressesPage />
              </RequireLogin>
            }
          />
          <Route
            path="wishlist"
            element={
              <RequireLogin>
                <WishlistPage />
              </RequireLogin>
            }
          />
          <Route
            path="offers"
            element={
              <RequireLogin>
                <OffersPage />
              </RequireLogin>
            }
          />
          <Route
            path="profile"
            element={
              <RequireLogin>
                <ProfilePage />
              </RequireLogin>
            }
          />
        </Route>
        <Route path="survey" element={<SurveyPage />} />
        <Route path="payment/vnpay-return" element={<VnPayReturnPage />} />
        <Route path="health" element={<HealthCheckPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
