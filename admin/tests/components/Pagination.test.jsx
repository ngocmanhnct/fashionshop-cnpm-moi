import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Pagination from '../../src/components/Pagination';

describe('Pagination', () => {
  it('ẩn khi chỉ 1 trang, chuyển trang bằng nút Trước/Sau', async () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <Pagination page={0} totalPages={1} onChange={onChange} />
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<Pagination page={0} totalPages={3} onChange={onChange} />);
    expect(screen.getByRole('button', { name: '‹ Trước' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Sau ›' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(screen.getByText('Trang 1/3')).toBeInTheDocument();
  });
});
