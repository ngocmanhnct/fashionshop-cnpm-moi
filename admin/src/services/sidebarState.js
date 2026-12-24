// Menu quản trị đang thu nhỏ hay mở rộng: nhớ trong localStorage để tải lại trang vẫn giữ.
export const SIDEBAR_KEY = 'fashionshop.sidebar';

export function isSidebarCompact() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'compact';
  } catch {
    return false;
  }
}

export function saveSidebarCompact(compact) {
  try {
    localStorage.setItem(SIDEBAR_KEY, compact ? 'compact' : 'full');
  } catch {
    /* localStorage bị chặn: chỉ nhớ đến lần tải trang sau. */
  }
}
