import { useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { WishlistContext } from '../context/wishlistContext';
import { getErrorMessage } from '../services/errorMessage';
import { rememberWish } from '../services/pendingWish';
import { useAuth } from './useAuth';

/** Trả về { ids, loadError, reload, setLiked, pendingFailure }, xem WishlistProvider. */
export function useWishlist() {
  const value = useContext(WishlistContext);
  if (!value) {
    throw new Error('useWishlist phải dùng bên trong <WishlistProvider>');
  }
  return value;
}

/**
 * Trạng thái và thao tác của nút "Yêu thích" cho 1 sản phẩm: { visible, liked, disabled, error,
 * toggle }. Khách chưa đăng nhập bấm thì sang trang đăng nhập, xong quay lại trang đang xem.
 * visible = false khi chưa biết ai đang đăng nhập.
 */
export function useWishlistToggle(productId) {
  const { user, loading: authLoading } = useAuth();
  const { ids, loadError, setLiked, pendingFailure } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  // null = chưa bấm lần nào ở nút này: hiện lỗi của món bấm trước khi đăng nhập (nếu có).
  const [error, setError] = useState(null);
  const loggedIn = Boolean(user);
  const liked = loggedIn && (ids ?? []).includes(productId);

  const toggle = async () => {
    if (!loggedIn) {
      rememberWish(productId);
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}${location.hash}` },
      });
      return;
    }
    setPending(true);
    setError('');
    try {
      await setLiked(productId, !liked);
    } catch (err) {
      setError(getErrorMessage(err, 'Không cập nhật được danh sách yêu thích'));
    } finally {
      setPending(false);
    }
  };

  const failedBefore = pendingFailure?.productId === productId ? pendingFailure.message : '';
  return {
    visible: !authLoading,
    liked,
    disabled: pending || (loggedIn && !ids && !loadError),
    error: error ?? failedBefore,
    toggle,
  };
}
