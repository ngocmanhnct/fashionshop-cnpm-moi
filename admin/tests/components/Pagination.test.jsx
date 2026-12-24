import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Pagination from '../../src/components/Pagination';

describe('Pagination', () => {
  const onChange = vi.fn();
  const pagination = (page, totalPages) => (
    <Pagination page={page} totalPages={totalPages} onChange={onChange} />
  );
  const input = () => screen.getByRole('textbox', { name: 'Số trang' });

  beforeEach(() => onChange.mockClear());

  it('ẩn khi chỉ 1 trang, chuyển trang bằng nút mũi tên', async () => {
    const { container, rerender } = render(pagination(0, 1));
    expect(container).toBeEmptyDOMElement();
    rerender(pagination(0, 3));
    const previous = screen.getByRole('button', { name: 'Trang trước' });
    expect(previous).toBeDisabled();
    expect(previous).toHaveTextContent('');
    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(input()).toHaveValue('1');
    expect(container).toHaveTextContent('Trang/ 3');
    rerender(pagination(2, 3));
    expect(input()).toHaveValue('3');
    expect(screen.getByRole('button', { name: 'Trang sau' })).toBeDisabled();
  });

  it('gõ số trang rồi nhấn Enter thì tới trang đó, kể cả trang cuối', async () => {
    const { rerender } = render(pagination(0, 211));
    await userEvent.clear(input());
    await userEvent.type(input(), '2');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(1);
    rerender(pagination(1, 211));
    await userEvent.clear(input());
    await userEvent.type(input(), '211{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(210);
    rerender(pagination(210, 211));
    expect(input()).toHaveValue('211');
    expect(input()).toHaveFocus();
  });

  it.each(['0', '212', ''])('số "%s" ngoài khoảng: báo lỗi, không chuyển trang', async (text) => {
    render(pagination(4, 211));
    await userEvent.clear(input());
    await userEvent.type(input(), `${text}{Enter}`);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Nhập số trang từ 1 đến 211');
    expect(input()).toBeInvalid();
    await userEvent.type(input(), '{Backspace}7');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('bỏ ký tự không phải số; rời ô mà chưa nhấn Enter thì hiện lại trang đang xem', async () => {
    render(pagination(4, 211));
    await userEvent.clear(input());
    await userEvent.type(input(), '-1a.2');
    expect(input()).toHaveValue('12');
    await userEvent.tab();
    expect(input()).toHaveValue('5');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('nhấn Enter khi vẫn là trang đang xem thì không tải lại', async () => {
    render(pagination(4, 211));
    await userEvent.type(input(), '{Enter}');
    expect(onChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue('5');
  });
});
