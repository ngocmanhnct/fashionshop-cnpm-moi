import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LanguageSwitch from '../../src/components/LanguageSwitch';
import { getLanguage, LANGUAGE_KEY, LANGUAGES } from '../../src/i18n';

const toggle = () => screen.getByRole('button', { name: /^(Ngôn ngữ|Language): / });
const flag = (name) => screen.getByRole('button', { name });
/** Tên các cờ đang sổ ra, từ trên xuống; bảng đang đóng thì rỗng. */
const openFlags = () => screen.queryAllByRole('listitem').map((item) => item.firstChild.title);

describe('LanguageSwitch', () => {
  afterEach(() => vi.restoreAllMocks());

  it('chỉ hiện cờ đang dùng, bấm vào mới sổ ra cờ của mọi ngôn ngữ, cờ đang dùng ở trên cùng', async () => {
    render(<LanguageSwitch />);
    expect(screen.getAllByRole('button')).toEqual([toggle()]);
    expect(toggle()).toHaveAccessibleName('Ngôn ngữ: Tiếng Việt');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(openFlags()).toEqual(['Tiếng Việt', 'English']);
    expect(openFlags()).toHaveLength(LANGUAGES.length);
    expect(flag('Tiếng Việt')).toHaveAttribute('aria-current', 'true');
    expect(flag('English')).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('list')).toHaveTextContent(/^$/);
  });

  it('chọn cờ khác thì đổi ngôn ngữ, nhớ lựa chọn, đóng bảng và cờ đó lên đầu', async () => {
    render(<LanguageSwitch />);
    await userEvent.click(toggle());
    await userEvent.click(flag('English'));
    expect(toggle()).toHaveAccessibleName('Language: English');
    expect(toggle()).toHaveFocus();
    expect(openFlags()).toEqual([]);
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('en');

    await userEvent.click(toggle());
    expect(openFlags()).toEqual(['English', 'Tiếng Việt']);
    await userEvent.click(flag('Tiếng Việt'));
    expect(toggle()).toHaveAccessibleName('Ngôn ngữ: Tiếng Việt');
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('vi');
  });

  it('Esc, bấm ra ngoài, bấm lại nút hay chọn đúng cờ đang dùng thì chỉ đóng bảng', async () => {
    render(<LanguageSwitch />);
    const closers = [
      () => userEvent.keyboard('{Escape}'),
      () => userEvent.click(document.body),
      () => userEvent.click(toggle()),
      () => userEvent.click(flag('Tiếng Việt')),
    ];
    for (const close of closers) {
      await userEvent.click(toggle());
      expect(openFlags()).not.toEqual([]);
      await close();
      expect(openFlags()).toEqual([]);
    }
    expect(getLanguage()).toBe('vi');
  });

  it('tab khác đổi ngôn ngữ thì tab này đổi theo', () => {
    render(<LanguageSwitch />);
    localStorage.setItem(LANGUAGE_KEY, 'en');
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: LANGUAGE_KEY })));
    expect(toggle()).toHaveAccessibleName('Language: English');
  });

  it('localStorage bị chặn thì vẫn đổi được ngôn ngữ', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bị chặn');
    });
    render(<LanguageSwitch />);
    await userEvent.click(toggle());
    await userEvent.click(flag('English'));
    expect(toggle()).toHaveAccessibleName('Language: English');
  });
});
