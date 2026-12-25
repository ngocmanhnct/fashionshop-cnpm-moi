// Menu trang quản trị: nhóm, mục, và cách tìm mục của đường dẫn hiện tại.

/**
 * Các mục quản trị, chia theo nhóm công việc. Tên mục không trùng tên nhóm (nhóm "Khách hàng" có
 * "Danh sách khách hàng", không có mục "Khách hàng"). Biểu tượng thuộc về nhóm; nhóm chỉ có 1 mục thì
 * menu hiện thẳng mục đó. child là tên trang con (vd /orders/5) trên dòng vị trí, children là tên
 * riêng của vài trang con. menuLabel là chữ ngắn hiện trên menu, khi tên nhóm ngay trên đã nói đủ ý
 * (menu thu nhỏ thì mục con bật ra không kèm tên nhóm nên vẫn hiện label).
 * Mọi tên ở đây là khóa của từ điển (locales/), nơi hiện gọi t().
 */
export const ADMIN_SECTIONS = [
  {
    key: 'tong-quan',
    title: 'layout.menu.overview',
    icon: 'home',
    links: [
      {
        to: '/',
        label: 'dashboard.title',
        end: true,
      },
    ],
  },
  {
    key: 'cua-hang',
    title: 'layout.menu.store',
    icon: 'store',
    links: [
      {
        to: '/products',
        label: 'product.products',
        child: 'product.edit',
        children: { new: 'product.add' },
      },
      { to: '/categories', label: 'catalog.categories' },
      { to: '/brands', label: 'catalog.brands' },
    ],
  },
  {
    key: 'ban-hang',
    title: 'layout.menu.sales',
    icon: 'bag',
    links: [
      {
        to: '/orders',
        label: 'order.orders',
        child: 'order.details',
      },
      {
        to: '/vouchers',
        label: 'voucher.vouchers',
        child: 'voucher.edit',
        children: { new: 'voucher.create' },
      },
    ],
  },
  {
    key: 'khach-hang',
    title: 'customer.customers',
    icon: 'users',
    links: [
      {
        to: '/customers',
        label: 'customer.list',
        menuLabel: 'layout.menu.list',
        child: 'customer.details',
      },
      {
        to: '/segments',
        label: 'layout.menu.segments',
        menuLabel: 'layout.menu.segmentsShort',
        child: 'segment.profile',
      },
    ],
  },
  {
    key: 'goi-y',
    title: 'layout.menu.recommendations',
    icon: 'chart',
    links: [
      {
        to: '/recommendations',
        label: 'recommendation.title',
        menuLabel: 'layout.menu.performance',
      },
    ],
  },
];

/**
 * Nhóm và mục quản trị của đường dẫn hiện tại (kể cả trang con như /orders/5). Mục có
 * end: true (Bảng điều khiển ở /) chỉ khớp đúng đường dẫn của nó, không khớp trang con. child là tên trang con đang xem, null khi đang ở chính mục đó.
 */
export function findAdminLocation(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  for (const section of ADMIN_SECTIONS) {
    const link = section.links.find(
      (l) => path === l.to || (!l.end && path.startsWith(`${l.to}/`))
    );
    if (link) {
      const rest = path.slice(link.to.length + 1);
      const child = rest ? (link.children?.[rest] ?? link.child ?? null) : null;
      return { section, link, child };
    }
  }
  return null;
}
