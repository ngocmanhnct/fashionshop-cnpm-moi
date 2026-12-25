import { describe, expect, it, vi } from 'vitest';
import { getLanguage, LANGUAGE_KEY } from '../src/i18n';

const locales = import.meta.glob('../src/locales/*/*.json', { eager: true, import: 'default' });
const sources = Object.values(
  import.meta.glob('../src/**/*.{js,jsx}', { eager: true, query: '?raw', import: 'default' })
).join('\n');
const apiSources = Object.values(
  import.meta.glob('../../api/src/**/*.ts', { eager: true, query: '?raw', import: 'default' })
).join('\n');

/** Mọi chữ của 1 ngôn ngữ, dạng { 'order.title': 'Đơn hàng #{{id}}' }. */
function wordsOf(language) {
  const words = {};
  const add = (key, value) => {
    if (typeof value === 'string') words[key] = value;
    else Object.entries(value).forEach(([name, child]) => add(`${key}.${name}`, child));
  };
  for (const [path, area] of Object.entries(locales)) {
    const [, folder, name] = path.match(/locales\/(\w+)\/(\w+)\.json$/);
    if (folder === language) add(name, area);
  }
  return words;
}

const matches = (text, pattern) => Array.from(text.matchAll(pattern), (match) => match[1]);
const unique = (list) => [...new Set(list)].sort();
/** Khóa chung của các dạng số ít, số nhiều (hậu tố của i18next, chỉ tiếng Anh cần). */
const baseOf = (key) => key.replace(/_(one|other)$/, '');

const vietnamese = wordsOf('vi');
const english = wordsOf('en');
// server.json chỉ có tiếng Anh: tiếng Việt là câu backend gửi sẵn.
const pageKeys = Object.keys(english).filter((key) => !key.startsWith('server.'));

describe('từ điển', () => {
  it('2 ngôn ngữ có cùng bộ khóa, chữ nào cũng có nội dung', () => {
    expect(unique(pageKeys.map(baseOf))).toEqual(unique(Object.keys(vietnamese)));
    const blank = Object.entries({ ...vietnamese, ...english }).filter(([, text]) => !text.trim());
    expect(blank).toEqual([]);
  });

  it('bản dịch giữ đủ số liệu và thẻ của câu tiếng Việt', () => {
    const shape = (text) => ({
      params: unique(matches(text, /\{\{(\w+)\}\}/g)),
      tags: matches(text, /<(\/?\w+)>/g).sort(),
    });
    for (const key of pageKeys) {
      expect(shape(english[key]), key).toEqual(shape(vietnamese[baseOf(key)]));
    }
  });

  it('khóa nào code dùng cũng có trong từ điển', () => {
    const areas = unique(Object.keys(vietnamese).map((key) => key.split('.')[0]));
    const used = unique(
      matches(sources, new RegExp(`['"]((?:${areas.join('|')})\\.[\\w.]+)['"]`, 'g'))
    );
    expect(used.length).toBeGreaterThan(400);
    // labels('order.status', [...]) dùng cả nhánh, không phải 1 khóa.
    const known = (key) =>
      Object.keys(vietnamese).some((k) => k === key || k.startsWith(`${key}.`));
    expect(used.filter((key) => !known(key))).toEqual([]);
  });

  it('mã lỗi nào backend gửi cũng có câu tiếng Anh, không thừa câu nào', () => {
    const codes = unique([
      ...matches(apiSources, /\bcoded\(\s*'(\w+)'/g),
      ...matches(apiSources, /\bcode: '(\w+)',\s*params:/g),
    ]);
    const translated = Object.keys(english).filter((key) => key.startsWith('server.error.'));
    expect(translated.map((key) => key.slice('server.error.'.length)).sort()).toEqual(codes);
  });
});

describe('chữ backend tự đặt', () => {
  it('tên mặc định của tài khoản quản trị viết giống hệt backend thì mới nhận ra để dịch', () => {
    const names = matches(apiSources, /\bfullName: '([^']+)'/g);
    expect(names).toEqual([vietnamese['auth.defaultName']]);
  });
});

describe('ngôn ngữ lúc mở trang', () => {
  it.each([
    [null, 'vi'],
    ['en', 'en'],
    ['fr', 'vi'],
  ])('đã nhớ %s thì mở bằng %s', async (saved, language) => {
    if (saved) localStorage.setItem(LANGUAGE_KEY, saved);
    vi.resetModules();
    await import('../src/i18n');
    expect(getLanguage()).toBe(language);
    expect(document.documentElement.lang).toBe(language);
  });
});
