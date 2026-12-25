import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { getLanguage, setLanguage } from '../src/i18n';

// Không bật globals của Vitest nên Testing Library không tự dọn: dọn DOM, ngôn ngữ và localStorage sau
// mỗi test để các test không ảnh hưởng nhau.
afterEach(() => {
  cleanup();
  if (getLanguage() !== 'vi') setLanguage('vi');
  localStorage.clear();
});
