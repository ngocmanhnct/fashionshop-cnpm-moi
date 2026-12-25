// Biểu tượng nét mảnh vẽ bằng SVG, không dùng thư viện icon. Luôn đi kèm chữ (hiện, ẩn hoặc
// aria-label cho trình đọc màn hình), nên biểu tượng tự nó aria-hidden.
const PATHS = {
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  receipt: 'M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4m-4 4h2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6 6 18',
  chevron: 'm6 9 6 6 6-6',
  chevronLeft: 'm15 6-6 6 6 6',
  chevronRight: 'm9 6 6 6-6 6',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4V8Zm0 0 8 4 8-4m-8 4v8',
  grid: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  tag: 'M3 12V4h8l10 10-8 8-10-10Zm5-4.5h.01',
  users:
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 9a6 6 0 0 1 12 0m1-17a4 4 0 0 1 0 8m5 9a6 6 0 0 0-4-5.7',
  pie: 'M12 3a9 9 0 1 0 9 9h-9V3Zm3 0.5A9 9 0 0 1 20.5 9H15V3.5Z',
  ticket: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7Zm10 0v10',
  chart: 'M4 4v16h16M8 16v-5m4 5V8m4 8v-3',
  logout: 'M14 4H5v16h9M10 12h11m-4-4 4 4-4 4',
  mail: 'M3 6h18v12H3V6Zm0 1 9 7 9-7',
  lock: 'M6 11h12v9H6v-9Zm2 0V8a4 4 0 0 1 8 0v3m-4 3.5v2',
  eyeOff:
    'M4 4l16 16M9.9 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-3 3.9M6.2 6.9A17.5 17.5 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.6-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  login: 'M10 4h9v16h-9M3 12h11m-4-4 4 4-4 4',
  store: 'M4 10v10h16V10M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Zm7 11v-5h4v5',
  bag: 'M5 8h14l1 13H4L5 8Zm4 3V7a3 3 0 0 1 6 0v4',
  panelClose:
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 0v16m7-11-3 3 3 3',
  panelOpen:
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 0v16m5-11 3 3-3 3',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  home: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5',
  bars: 'M5 20v-7m7 7V9m7 11V4',
  calendar: 'M4 6h16v14H4V6Zm0 5h16M8 3v4m8-4v4',
  cart: 'M3 4h2.5l2.3 11h9.7L20 7.5H6.3M9 20h.01M16.5 20h.01',
  arrowRight: 'M5 12h14m-5-5 5 5-5 5',
  arrowUp: 'M12 19V5m-5 5 5-5 5 5',
  arrowDown: 'M12 5v14m-5-5 5 5 5-5',
  sort: 'm8 10 4-4 4 4m-8 4 4 4 4-4',
  percent: 'M18 6 6 18M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm8 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 4 4',
  broom:
    'M20.5 3.5 13 11M10.5 8.5l5 5c-2.2 1.8-3.8 4.5-4.5 7.5l-8-8c3-.7 5.7-2.3 7.5-4.5ZM5.7 15.7 8 14.1m.3 4.2 1.6-2.3',
  star: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5Z',
};

/**
 * Biểu tượng tên name (xem danh sách đường vẽ ở trên), nét theo màu chữ của khối chứa nó.
 */
function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export default Icon;
