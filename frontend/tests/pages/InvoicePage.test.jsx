import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import InvoicePage from '../../src/pages/InvoicePage';
import * as orderApi from '../../src/services/orderApi';
import { authValue, renderWithContext, users } from '../renderWithContext';

vi.mock('../../src/services/orderApi');

const ORDER = {
  id: 55,
  status: 'PROCESSING',
  paymentMethod: 'ONLINE',
  paymentStatus: 'PAID',
  paymentTransactionNo: '14000001',
  createdAt: '2026-10-29T09:00:00',
  paidAt: '2026-10-29T09:05:00',
  recipientName: 'Mạnh',
  phone: '0901234567',
  addressDetail: 'Thủ Đức',
  items: [
    {
      variantId: 11,
      productName: 'Balo du lịch',
      variantLabel: 'Đen',
      unitPrice: 224000,
      quantity: 2,
      lineTotal: 448000,
    },
  ],
  subtotal: 448000,
  shippingFee: 30000,
  discount: 30000,
  total: 448000,
};

const renderPage = () =>
  renderWithContext(<InvoicePage />, {
    auth: authValue({ user: users.CUSTOMER }),
    path: '/orders/55/invoice',
    route: '/orders/:id/invoice',
  });

describe('InvoicePage', () => {
  beforeEach(() => {
    vi.mocked(orderApi.getOrder).mockResolvedValue(ORDER);
  });

  it('hóa đơn đủ số, ngày, người mua, dòng hàng, tổng tiền và số tiền bằng chữ', async () => {
    window.print = vi.fn();
    renderPage();
    expect(await screen.findByRole('heading', { name: 'HÓA ĐƠN BÁN HÀNG' })).toBeInTheDocument();
    expect(screen.getByText('Ngày 29 tháng 10 năm 2026')).toBeInTheDocument();
    expect(screen.getByText('000055')).toBeInTheDocument();
    expect(screen.getByText('14000001')).toBeInTheDocument();
    expect(screen.getByText('Đơn vị bán hàng:')).toBeInTheDocument();
    expect(screen.getByText('Mã số thuế:')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: '1 2 3 4 5 6 = 4 × 5' })).toBeInTheDocument();
    const row = screen.getByRole('row', { name: /Balo du lịch/ });
    expect(within(row).getByText('Balo du lịch (Đen)')).toBeInTheDocument();
    expect(within(row).getByText('Cái')).toBeInTheDocument();
    expect(screen.getByText('Bốn trăm bốn mươi tám nghìn đồng')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'In / Lưu PDF' }));
    expect(window.print).toHaveBeenCalled();
  });

  it('đơn chưa thanh toán, chưa giao thì không có hóa đơn', async () => {
    vi.mocked(orderApi.getOrder).mockResolvedValue({ ...ORDER, paymentStatus: 'PENDING' });
    renderPage();
    expect(await screen.findByText(/chỉ xuất được/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'In / Lưu PDF' })).not.toBeInTheDocument();
  });
});
