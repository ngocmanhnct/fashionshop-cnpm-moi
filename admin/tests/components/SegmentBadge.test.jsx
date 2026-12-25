import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SegmentBadge from '../../src/components/SegmentBadge';
import { setLanguage } from '../../src/i18n';

describe('SegmentBadge', () => {
  it('nhãn nhóm theo mã, chưa phân nhóm theo BR-24', () => {
    const { rerender } = render(<SegmentBadge segment={null} />);
    expect(screen.getByText('Chưa phân nhóm (chưa có đơn Đã giao)')).toBeInTheDocument();
    rerender(<SegmentBadge segment={{ code: 'AT_RISK', name: 'Có nguy cơ rời bỏ' }} />);
    expect(screen.getByText('Có nguy cơ rời bỏ')).toHaveClass('segment-at-risk');
  });

  it('tiếng Anh: tên nhóm dịch theo mã, nhóm chưa có bản dịch giữ tên của backend', () => {
    setLanguage('en');
    const { rerender } = render(<SegmentBadge segment={{ code: 'LOST', name: 'Đã rời bỏ' }} />);
    expect(screen.getByText('Lost customers')).toBeInTheDocument();
    rerender(<SegmentBadge segment={{ code: 'NHOM_MOI', name: 'Nhóm mới' }} />);
    expect(screen.getByText('Nhóm mới')).toBeInTheDocument();
  });
});
