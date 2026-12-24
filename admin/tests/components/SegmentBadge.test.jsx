import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SegmentBadge from '../../src/components/SegmentBadge';

describe('SegmentBadge', () => {
  it('nhãn nhóm theo mã, chưa phân nhóm theo BR-24', () => {
    const { rerender } = render(<SegmentBadge segment={null} />);
    expect(screen.getByText('Chưa phân nhóm (chưa có đơn Đã giao)')).toBeInTheDocument();
    rerender(<SegmentBadge segment={{ code: 'AT_RISK', name: 'Có nguy cơ rời bỏ' }} />);
    expect(screen.getByText('Có nguy cơ rời bỏ')).toHaveClass('segment-at-risk');
  });
});
