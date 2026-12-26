import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Avatar from '../../src/components/Avatar';

describe('Avatar', () => {
  it('chưa đặt ảnh thì hiện chữ cái đầu của tên gọi', () => {
    const { container } = render(<Avatar name="Trần Bình" url={null} />);
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('có ảnh thì lấy từ backend; ảnh hỏng thì về chữ cái, đổi ảnh khác thì hiện lại', () => {
    const { container, rerender } = render(<Avatar name="Trần Bình" url="/api/avatars/aa" />);
    const image = () => container.querySelector('img');
    expect(image()).toHaveAttribute('src', 'http://localhost:8080/api/avatars/aa');
    expect(screen.queryByText('B')).toBeNull();
    fireEvent.error(image());
    expect(image()).toBeNull();
    expect(screen.getByText('B')).toBeInTheDocument();
    rerender(<Avatar name="Trần Bình" url="/api/avatars/bb" />);
    expect(image()).toHaveAttribute('src', 'http://localhost:8080/api/avatars/bb');
  });
});
