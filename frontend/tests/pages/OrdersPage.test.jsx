import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OrdersPage from '../../src/pages/OrdersPage';
import { getOrderCounts, listOrders } from '../../src/services/orderApi';
import { getPendingReviews, saveMyReview } from '../../src/services/reviewApi';
import { authValue, renderWithContext, users } from '../renderWithContext';

vi.mock('../../src/services/orderApi');
vi.mock('../../src/services/reviewApi');

const order = (id, status, itemCount = 1) => ({
  id,
  status,
  itemCount,
  total: 654000,
  createdAt: '2026-12-25T08:20:00',
  thumbnails: Array.from({ length: Math.min(itemCount, 5) }, (_, i) => ({
    variantId: i + 1,
    productId: i + 1,
    productName: `Áo ${i + 1}`,
    thumbnailUrl: `/anh-hm/${i + 1}.webp`,
    categoryName: 'Áo',
  })),
});
const pageOf = (content, page = 0, totalPages = 1) => ({
  content,
  page,
  size: 10,
  totalElements: content.length,
  totalPages,
});

function renderPage(path = '/orders') {
  return renderWithContext(<OrdersPage />, { auth: authValue({ user: users.CUSTOMER }), path });
}

describe('OrdersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getOrderCounts.mockResolvedValue({
      PENDING: 1,
      PROCESSING: 2,
      SHIPPING: 3,
      DELIVERED: 5,
      CANCELLED: 0,
    });
    getPendingReviews.mockResolvedValue({ total: 0, items: [] });
    listOrders.mockResolvedValue(
      pageOf([order(268, 'PROCESSING', 6), order(267, 'DELIVERED')], 0, 2)
    );
  });

  it('thẻ lọc kèm số đơn, thẻ không có gì thì ẩn; đơn đầu mở sẵn ảnh sản phẩm, bấm vào đơn thì mở, đóng', async () => {
    renderPage();
    for (const name of ['Tất cả (11)', 'Chờ xử lý (1)', 'Đang giao (3)', 'Đã giao (5)']) {
      expect(await screen.findByRole('link', { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole('link', { name: /Đã hủy|Chờ đánh giá/ })).not.toBeInTheDocument();
    const [first, second] = await screen.findAllByRole('button', { name: /^Đơn #/ });
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(second).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Xem chi tiết đơn #267' })).toHaveAttribute(
      'href',
      '/orders/267'
    );
    expect(screen.getAllByRole('link', { name: /^Áo/ })).toHaveLength(5);
    expect(screen.getByText('+1')).toBeInTheDocument();

    await userEvent.click(first);
    expect(screen.queryByRole('link', { name: /^Áo/ })).not.toBeInTheDocument();
    await userEvent.click(second);
    expect(screen.getAllByRole('link', { name: /^Áo/ })).toHaveLength(1);
  });

  it('chọn thẻ thì lọc theo trạng thái, chuyển trang giữ nguyên thẻ', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('link', { name: 'Đang giao (3)' }));
    expect(listOrders).toHaveBeenLastCalledWith(0, 10, ['SHIPPING']);
    await userEvent.click(await screen.findByRole('button', { name: 'Trang 2' }));
    expect(listOrders).toHaveBeenLastCalledWith(1, 10, ['SHIPPING']);
  });

  it('thẻ Chờ đánh giá: đánh giá xong thì số trên thẻ giảm', async () => {
    getPendingReviews.mockResolvedValue({
      total: 1,
      items: [{ productId: 3, productName: 'Balo', orderId: 5, orderedAt: '2026-11-01T09:00:00' }],
    });
    saveMyReview.mockResolvedValue({ rating: 4 });
    renderPage('/orders?tab=review');
    await userEvent.click(await screen.findByRole('button', { name: 'Đánh giá' }));
    await userEvent.click(screen.getByLabelText('4 sao'));
    await userEvent.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));
    expect(await screen.findByRole('link', { name: 'Chờ đánh giá (0)' })).toBeInTheDocument();
    expect(listOrders).not.toHaveBeenCalled();
  });

  it('không có đơn, không có gì chờ đánh giá', async () => {
    listOrders.mockResolvedValue(pageOf([], 0, 0));
    const { unmount } = renderPage('/orders?tab=cancelled');
    expect(await screen.findByText('Không có đơn nào ở mục "Đã hủy".')).toBeInTheDocument();
    unmount();
    renderPage('/orders?tab=review');
    expect(await screen.findByText('Không có sản phẩm nào chờ đánh giá.')).toBeInTheDocument();
  });

  it('tải lỗi thì cho thử lại', async () => {
    listOrders.mockRejectedValueOnce({ response: { status: 500 } });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('button', { name: 'Đơn #268' })).toBeInTheDocument();
  });
});
