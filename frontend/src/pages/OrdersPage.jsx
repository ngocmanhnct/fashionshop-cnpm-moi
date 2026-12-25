import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import { BagArt, BoxArt } from '../components/OrderArt';
import OrderCard from '../components/OrderCard';
import PageNumbers from '../components/PageNumbers';
import PendingReviews from '../components/PendingReviews';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../services/errorMessage';
import { getOrderCounts, listOrders } from '../services/orderApi';
import { countOfTab, findOrderTab, ORDER_TABS, REVIEW_TAB } from '../services/orderTabs';
import { getPendingReviews } from '../services/reviewApi';

const PAGE_SIZE = 10;

/**
 * Trang "Đơn hàng của tôi" /orders (US-11): hàng thẻ lọc theo trạng thái kèm số lượng (thẻ không có
 * gì thì ẩn) rồi danh sách đơn, mới nhất trước. Thẻ "Chờ đánh giá" hiện sản phẩm đã nhận chưa đánh giá (US-15). Thẻ lưu ở
 * ?tab=, trang ở ?page= (đếm từ 1).
 */
function OrdersPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const tab = findOrderTab(searchParams.get('tab'));
  const counts = useApiData(`order-counts:${user.id}`, getOrderCounts);
  const pending = useApiData(`pending-reviews:${user.id}`, getPendingReviews);
  // Sản phẩm vừa đánh giá: giữ ở đây để số trên thẻ giảm theo và đổi thẻ rồi quay lại không mất dấu.
  const [doneIds, setDoneIds] = useState([]);

  const countOf = (item) => {
    if (item.key !== REVIEW_TAB) return countOfTab(item, counts.data);
    return pending.data ? pending.data.total - doneIds.length : null;
  };
  // Thẻ đang xem luôn hiện, để đánh giá xong sản phẩm cuối thì thẻ không biến mất.
  const visibleTabs = ORDER_TABS.filter(
    (item) => item.key === 'all' || item === tab || countOf(item) > 0
  );

  return (
    <div>
      <header className="orders-hero">
        <BagArt className="orders-hero-bag" sparkle={false} />
        <div>
          <h1>Đơn hàng của tôi</h1>
          <p>Theo dõi và quản lý đơn hàng của bạn tại đây</p>
        </div>
        <BoxArt className="orders-hero-box" />
      </header>

      <nav aria-label="Lọc đơn hàng">
        <ul className="order-tabs">
          {visibleTabs.map((item) => {
            const count = countOf(item);
            return (
              <li key={item.key}>
                <Link
                  to={item.key === 'all' ? '/orders' : `/orders?tab=${item.key}`}
                  className="chip"
                  aria-current={item === tab ? 'page' : undefined}
                >
                  <Icon name={item.icon} size={18} className={`icon-${item.icon}`} />
                  {item.label}
                  {count !== null && ` (${count})`}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {tab.key === REVIEW_TAB ? (
        <ReviewTab
          pending={pending}
          doneIds={doneIds}
          onReviewed={(productId) => setDoneIds((ids) => [...ids, productId])}
        />
      ) : (
        // key: đổi thẻ thì bỏ danh sách của thẻ cũ, không hiện nhầm trong lúc tải.
        <OrderList key={tab.key} tab={tab} />
      )}
    </div>
  );
}

function OrderList({ tab }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam - 1 : 0;
  const { data, lastData, error, loading, reload } = useApiData(page, (p) =>
    listOrders(p, PAGE_SIZE, tab.statuses)
  );
  const orders = data ?? lastData;

  const changePage = (next) => {
    const params = new URLSearchParams(searchParams);
    if (next === 0) params.delete('page');
    else params.set('page', String(next + 1));
    setSearchParams(params);
  };

  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!orders) return <p className="muted">Đang tải...</p>;
  if (orders.totalElements === 0) {
    return (
      <EmptyState icon="receipt">
        <p>
          {tab.key === 'all'
            ? 'Bạn chưa có đơn hàng nào.'
            : `Không có đơn nào ở mục "${tab.label}".`}
        </p>
        <Link to="/products" className="btn btn-primary">
          Xem sản phẩm
        </Link>
      </EmptyState>
    );
  }
  return (
    <>
      <ul className="order-list" aria-busy={loading}>
        {orders.content.map((order, index) => (
          <OrderCard key={order.id} order={order} defaultOpen={index === 0} />
        ))}
      </ul>
      <PageNumbers page={orders.page} totalPages={orders.totalPages} onChange={changePage} />
    </>
  );
}

function ReviewTab({ pending, doneIds, onReviewed }) {
  const { data, error, reload } = pending;
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <p className="muted">Đang tải...</p>;
  if (data.items.length === 0) {
    return (
      <EmptyState icon="star">
        <p>Không có sản phẩm nào chờ đánh giá.</p>
        <Link to="/orders" className="btn btn-ghost">
          Xem tất cả đơn
        </Link>
      </EmptyState>
    );
  }
  return <PendingReviews data={data} doneIds={doneIds} onReviewed={onReviewed} />;
}

function LoadError({ error, onRetry }) {
  return (
    <div className="alert alert-error">
      <p>{getErrorMessage(error, 'Không tải được đơn hàng')}</p>
      <button type="button" className="btn btn-ghost" onClick={onRetry}>
        Thử lại
      </button>
    </div>
  );
}

export default OrdersPage;
