// Biểu tượng nét mảnh vẽ bằng SVG, không dùng thư viện icon. Luôn đi kèm chữ (hiện, ẩn hoặc
// aria-label cho trình đọc màn hình), nên biểu tượng tự nó aria-hidden.
const PATHS = {
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  receipt: 'M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4m-4 4h2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6 6 18',
  closeMenu: 'M4 4l16 16M20 4 4 20',
  chevron: 'm6 9 6 6 6-6',
  chevronLeft: 'm15 6-6 6 6 6',
  chevronRight: 'm9 6 6 6-6 6',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4V8Zm0 0 8 4 8-4m-8 4v8',
  grid: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  tag: 'M3 12V4h8l10 10-8 8-10-10Zm5-4.5h.01',
  users:
    'M9.5 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5ZM4 20a5.5 5.5 0 0 1 11 0m.5-16a3.75 3.75 0 0 1 0 7.5M20 20a5.5 5.5 0 0 0-3.5-5.1',
  pie: 'M12 3a9 9 0 1 0 9 9h-9V3Zm3 0.5A9 9 0 0 1 20.5 9H15V3.5Z',
  ticket: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7Zm10 0v10',
  chart: 'M4 4v16h16M8 16v-5m4 5V8m4 8v-3',
  logout: 'M14 4H5v16h9M10 12h11m-4-4 4 4-4 4',
  mail: 'M3 6h18v12H3V6Zm0 1 9 7 9-7',
  key: 'M15 14.5a5.5 5.5 0 1 0-5.2-3.7L4 16.6V20h3.4v-2.2h2.2v-2.2l1.6-1.4a5.5 5.5 0 0 0 3.8.3Zm1.5-7h.01',
  save: 'M4 4h12.5L20 7.5V20H4V4Zm4 0v5h7V4M8 20v-6.5h8V20',
  lock: 'M6 11h12v9H6v-9Zm2 0V8a4 4 0 0 1 8 0v3m-4 3.5v2',
  eyeOff:
    'M4 4l16 16M9.9 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-3 3.9M6.2 6.9A17.5 17.5 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.6-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  login: 'M10 4h9v16h-9M3 12h11m-4-4 4 4-4 4',
  store:
    'M5 11v9h14v-9M4 9l2-5h12l2 5a2.67 2.67 0 0 1-5.33 0 2.67 2.67 0 0 1-5.34 0A2.67 2.67 0 0 1 4 9Zm6 11v-5h4v5',
  bag: 'M5 8h14l1 12H4L5 8Zm4 3V7a3 3 0 0 1 6 0v4',
  panelClose:
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2.5 0v16m6.75-10-2 2 2 2',
  panelOpen:
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2.5 0v16m4.75-10 2 2-2 2',
  settings:
    'M10.4 6.22L10.63 4L13.37 4L13.6 6.22L14.96 6.78L16.69 5.37L18.63 7.31L17.22 9.04L17.78 10.4L20 10.63L20 13.37L17.78 13.6L17.22 14.96L18.63 16.69L16.69 18.63L14.96 17.22L13.6 17.78L13.37 20L10.63 20L10.4 17.78L9.04 17.22L7.31 18.63L5.37 16.69L6.78 14.96L6.22 13.6L4 13.37L4 10.63L6.22 10.4L6.78 9.04L5.37 7.31L7.31 5.37L9.04 6.78ZM12 14.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  home: 'M4 11 12 4l8 7M6 9.25V20h4.5v-5.5h3V20H18V9.25',
  bars: 'M5 20v-7m7 7V9m7 11V4',
  calendar: 'M4 6h16v14H4V6Zm0 5h16M8 3v4m8-4v4',
  cart: 'M3 4h2.5l2.3 11h9.7L20 7.5H6.3M9 20h.01M16.5 20h.01',
  arrowRight: 'M5 12h14m-5-5 5 5-5 5',
  arrowUp: 'M12 19V5m-5 5 5-5 5 5',
  arrowDown: 'M12 5v14m-5-5 5 5 5-5',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7L20 8.5M20 4v4.5h-4.5',
  sort: 'm8 10 4-4 4 4m-8 4 4 4 4-4',
  percent: 'M18 6 6 18M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm8 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 4 4',
  broom:
    'M20.5 3.5 13 11M10.5 8.5l5 5c-2.2 1.8-3.8 4.5-4.5 7.5l-8-8c3-.7 5.7-2.3 7.5-4.5ZM5.7 15.7 8 14.1m.3 4.2 1.6-2.3',
  star: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5Z',
  crown: 'M4 18h16M4.5 15 3 7l5 3.5L12 5l4 5.5L21 7l-1.5 8h-15Z',
  heart: 'M12 20C5 15.5 3 12 3 8.8A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 1.8C21 12 19 15.5 12 20Z',
  userPlus: 'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0M19 7v6m-3-3h6',
  alert: 'M12 4 2.5 20h19L12 4Zm0 6v4.5m0 2.5h.01',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3.5 2',
  bulb: 'M9 17.5h6M10 21h4M9 17.5c0-2.5-3-3.8-3-7.5a6 6 0 0 1 12 0c0 3.7-3 5-3 7.5',
  clipboard: 'M8 5H5v16h14V5h-3M8 3h8v4H8V3Zm0 8.5h8m-8 4h5',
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
