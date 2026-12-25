// Các thẻ lọc ở trang Đơn hàng của tôi. key nằm trên đường dẫn (?tab=), statuses gửi cho backend.

/** Thẻ hiện sản phẩm chờ đánh giá (US-15) thay cho danh sách đơn. */
export const REVIEW_TAB = 'review';

export const ORDER_TABS = [
  { key: 'all', label: 'Tất cả', icon: 'grid', statuses: [] },
  { key: 'pending', label: 'Chờ xử lý', icon: 'clock', statuses: ['PENDING'] },
  { key: REVIEW_TAB, label: 'Chờ đánh giá', icon: 'star', statuses: [] },
  { key: 'processing', label: 'Đang xử lý', icon: 'gear', statuses: ['PROCESSING'] },
  { key: 'shipping', label: 'Đang giao', icon: 'truck', statuses: ['SHIPPING'] },
  { key: 'delivered', label: 'Đã giao', icon: 'checkCircle', statuses: ['DELIVERED'] },
  { key: 'cancelled', label: 'Đã hủy', icon: 'close', statuses: ['CANCELLED'] },
];

/** Thẻ ứng với ?tab=; thiếu hoặc lạ thì là "Tất cả". */
export function findOrderTab(key) {
  return ORDER_TABS.find((tab) => tab.key === key) ?? ORDER_TABS[0];
}

/** Số đơn của thẻ theo kết quả getOrderCounts; chưa tải được thì null. */
export function countOfTab(tab, counts) {
  if (!counts) return null;
  const statuses = tab.statuses.length > 0 ? tab.statuses : Object.keys(counts);
  return statuses.reduce((sum, status) => sum + counts[status], 0);
}
