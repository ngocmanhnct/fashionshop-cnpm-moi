import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

// Ngôn ngữ của trang quản trị: tiếng Việt (mặc định) và tiếng Anh. Chữ nằm ở locales/<ngôn ngữ>/, mỗi khu
// vực 1 file, 2 ngôn ngữ cùng bộ khóa; code chỉ gọi t('order.title'). Đổi ngôn ngữ thì App vẽ lại cả
// trang, nên t() phải gọi trong lúc vẽ hay lúc xử lý thao tác, không gán sẵn vào hằng số ngoài hàm (bảng
// nhãn thì dùng labels()).
export const LANGUAGE_KEY = 'fashionshop.language';
/** Mọi ngôn ngữ của trang quản trị; thêm ngôn ngữ thì thêm từ điển và tên (languageNames.js), lá cờ (LanguageFlag.jsx). */
export const LANGUAGES = ['vi', 'en'];
const [DEFAULT_LANGUAGE] = LANGUAGES;

const resources = Object.fromEntries(LANGUAGES.map((language) => [language, { translation: {} }]));
const files = import.meta.glob('./locales/*/*.json', { eager: true, import: 'default' });
for (const [path, words] of Object.entries(files)) {
  const [language, area] = path.replace(/^\.\/locales\/|\.json$/g, '').split('/');
  resources[language].translation[area] = words;
}

/** Ngôn ngữ đã chọn lần trước. Chưa chọn thì tiếng Việt, kể cả khi trình duyệt để ngôn ngữ khác. */
function savedLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return LANGUAGES.includes(saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

const markPage = (language) => {
  document.documentElement.lang = language;
};

i18next.on('languageChanged', markPage);
i18next.use(initReactI18next).init({
  resources,
  lng: savedLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  initAsync: false,
  // React đã tự chống chèn mã vào trang.
  interpolation: { escapeValue: false },
});
markPage(i18next.language);

// Tab khác đổi ngôn ngữ thì tab này đổi theo (key null: tab kia xóa toàn bộ localStorage).
window.addEventListener('storage', (event) => {
  if (event.key === LANGUAGE_KEY || event.key === null) i18next.changeLanguage(savedLanguage());
});

export const getLanguage = () => i18next.language;

/** Đổi ngôn ngữ và nhớ lựa chọn cho lần sau. */
export function setLanguage(language) {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    /* localStorage bị chặn: chỉ đổi đến lần tải trang sau. */
  }
  return i18next.changeLanguage(language);
}

/** Chữ theo ngôn ngữ đang dùng. */
export const t = (key, options) => i18next.t(key, options);

/** Bảng nhãn { mã: chữ }, đọc từ điển mỗi lần dùng nên đổi ngôn ngữ là nhãn đổi theo. */
export function labels(prefix, codes) {
  const table = {};
  for (const code of codes) {
    Object.defineProperty(table, code, { enumerable: true, get: () => t(`${prefix}.${code}`) });
  }
  return table;
}

/**
 * Chữ backend viết sẵn bằng tiếng Việt (lỗi, tên nhóm khách): tiếng Anh tra theo mã trong
 * locales/en/server.json, tiếng Việt hoặc mã chưa có bản dịch thì giữ nguyên chữ của backend.
 */
export function fromServer(key, original, params) {
  return i18next.exists(`server.${key}`) ? t(`server.${key}`, params) : original;
}
