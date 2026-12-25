import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Layout from '../../src/components/Layout';
import { LANGUAGE_KEY, LANGUAGES } from '../../src/i18n';
import { SIDEBAR_KEY } from '../../src/services/sidebarState';
import { THEME_KEY } from '../../src/services/theme';
import { renderWithContext } from '../renderWithContext';

const renderLayout = () => renderWithContext(<Layout />, { path: '/orders', route: '/*' });
const sidebar = () => screen.getByRole('complementary', { name: /^(Menu quản trị|Admin menu)$/ });
const button = () => within(sidebar()).getByRole('button', { name: /^(Cài đặt|Settings)$/ });
const option = (name) => screen.queryByRole('radio', { name });
const darkSwitch = () => screen.queryByRole('switch', { name: /^(Giao diện tối|Dark theme)$/ });

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('SettingsMenu', () => {
  it('bấm nút cài đặt mới hiện nút gạt ngôn ngữ và giao diện, đúng với cái đang dùng', async () => {
    renderLayout();
    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(darkSwitch()).toBeNull();

    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-expanded', 'true');
    const languages = within(screen.getByRole('radiogroup', { name: 'Ngôn ngữ' }));
    expect(languages.getAllByRole('radio')).toHaveLength(LANGUAGES.length);
    expect(option('Tiếng Việt')).toBeChecked();
    expect(option('English')).not.toBeChecked();
    expect(darkSwitch()).not.toBeChecked();
  });

  it('chọn thì đổi ngay, nhớ lựa chọn và bảng vẫn mở để đổi tiếp', async () => {
    renderLayout();
    await userEvent.click(button());
    await userEvent.click(option('English'));
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('en');
    expect(option('English')).toBeChecked();

    await userEvent.click(darkSwitch());
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(darkSwitch()).toBeChecked();
  });

  it('Esc, bấm ra ngoài, bấm lại nút hay sang trang khác thì đóng', async () => {
    renderLayout();
    const closers = [
      () => userEvent.keyboard('{Escape}'),
      () => userEvent.click(document.body),
      () => userEvent.click(button()),
      () => userEvent.click(within(sidebar()).getByRole('link', { name: 'Sản phẩm' })),
    ];
    for (const close of closers) {
      await userEvent.click(button());
      expect(darkSwitch()).toBeInTheDocument();
      await close();
      expect(darkSwitch()).toBeNull();
    }
  });

  it('Esc đưa con trỏ về nút cài đặt', async () => {
    renderLayout();
    await userEvent.click(button());
    await userEvent.click(darkSwitch());
    await userEvent.keyboard('{Escape}');
    expect(button()).toHaveFocus();
  });

  it('menu thu nhỏ vẫn mở được bảng', async () => {
    localStorage.setItem(SIDEBAR_KEY, 'compact');
    renderLayout();
    await userEvent.click(button());
    expect(option('Tiếng Việt')).toBeChecked();
  });

  it('trong ngăn kéo: Esc lần đầu chỉ đóng bảng, lần sau mới đóng ngăn kéo', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    renderLayout();
    await userEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    await userEvent.click(button());
    await userEvent.keyboard('{Escape}');
    expect(darkSwitch()).toBeNull();
    expect(sidebar()).toHaveClass('is-open');
    await userEvent.keyboard('{Escape}');
    expect(sidebar()).not.toHaveClass('is-open');
  });
});
