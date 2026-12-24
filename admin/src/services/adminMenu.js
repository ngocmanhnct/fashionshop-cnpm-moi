// Menu trang quản trị: nhóm, mục, và cách tìm mục của đường dẫn hiện tại.

/**
 * Các mục quản trị, chia theo nhóm công việc. Tên mục không trùng tên nhóm (nhóm "Khách hàng" có
 * "Danh sách khách hàng", không có mục "Khách hàng"). Biểu tượng thuộc về nhóm; nhóm chỉ có 1 mục thì
 * menu hiện thẳng mục đó. child là tên trang con (vd /orders/5) trên dòng vị trí, children là tên
 * riêng của vài trang con. menuLabel là chữ ngắn hiện trên menu, khi tên nhóm ngay trên đã nói đủ ý.
 */
export const ADMIN_SECTIONS = [
  {
    key: 'tong-quan',
    title: 'Tổng quan',
    icon: 'home',
    links: [
      {
        to: '/',
        label: 'Bảng điều khiển',
        end: true,
      },
    ],
  },
  {
    key: 'cua-hang',
    title: 'Cửa hàng',
    icon: 'store',
    links: [
      {
        to: '/products',
        label: 'Sản phẩm',
        child: 'Sửa sản phẩm',
        children: { new: 'Thêm sản phẩm' },
      },
      { to: '/categories', label: 'Danh mục' },
      { to: '/brands', label: 'Thương hiệu' },
    ],
  },
  {
    key: 'ban-hang',
    title: 'Bán hàng',
    icon: 'bag',
    links: [
      {
        to: '/orders',
        label: 'Đơn hàng',
        child: 'Chi tiết đơn hàng',
      },
      {
        to: '/vouchers',
        label: 'Mã giảm giá',
        child: 'Sửa mã giảm giá',
        children: { new: 'Tạo mã giảm giá' },
      },
    ],
  },
  {
    key: 'khach-hang',
    title: 'Khách hàng',
    icon: 'users',
    links: [
      {
        to: '/customers',
        label: 'Danh sách khách hàng',
        menuLabel: 'Danh sách',
        child: 'Chi tiết khách hàng',
      },
      {
        to: '/segments',
        label: 'Phân nhóm khách hàng',
        menuLabel: 'Phân nhóm',
        child: 'Hồ sơ nhóm',
      },
    ],
  },
  {
    key: 'goi-y',
    title: 'Gợi ý sản phẩm',
    icon: 'chart',
    links: [
      {
        to: '/recommendations',
        label: 'Hiệu quả gợi ý',
        menuLabel: 'Hiệu quả',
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
