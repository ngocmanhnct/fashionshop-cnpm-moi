import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OrderListPage from '../../src/pages/OrderListPage';
import ProductListPage from '../../src/pages/ProductListPage';
import * as catalogApi from '../../src/services/catalogApi';
import * as orderAdminApi from '../../src/services/orderAdminApi';
import * as productAdminApi from '../../src/services/productAdminApi';
import { answerConfirm } from '../confirmDialog';
import { renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/orderAdminApi');
vi.mock('../../src/services/productAdminApi');
vi.mock('../../src/services/catalogApi');

const emptyPage = { content: [], page: 0, totalPages: 1, totalElements: 0 };
const product = (id, name) => ({
  id,
  name,
  categoryName: 'Giày',
  brandName: null,
  minPrice: 100000,
  maxPrice: 100000,
  totalStock: 3,
  deletedAt: null,
});

describe('trang danh sách quản trị (issue #104)', () => {
  beforeEach(() => {
    vi.mocked(orderAdminApi.searchOrders).mockResolvedValue(emptyPage);
    vi.mocked(catalogApi.getCategories).mockResolvedValue([]);
  });

  it('lọc đơn bằng ô chọn: giữ bộ lọc trên URL, đổi trạng thái thì về trang 1', async () => {
    renderWithContext(<OrderListPage />, {
      path: '/orders?status=REFUND_FAILED&page=2',
    });
    await waitFor(() =>
      expect(orderAdminApi.searchOrders).toHaveBeenCalledWith({
        status: '',
        refundStatus: 'FAILED',
        keyword: '',
        page: 1,
      })
    );
    const select = screen.getByLabelText('Lọc theo trạng thái');
    expect(select).toHaveValue('REFUND_FAILED');
    await userEvent.selectOptions(select, 'PENDING');
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    await waitFor(() =>
      expect(orderAdminApi.searchOrders).toHaveBeenLastCalledWith({
        status: 'PENDING',
        refundStatus: '',
        keyword: '',
        page: 0,
      })
    );
  });

  it('danh sách sản phẩm chỉ nhận kết quả lần lọc mới nhất và xóa lỗi cũ', async () => {
    let resolveSlow;
    vi.mocked(productAdminApi.searchProducts)
      .mockRejectedValueOnce({ response: { data: { detail: 'Lỗi tải lần đầu' } } })
      .mockImplementationOnce(() => new Promise((resolve) => (resolveSlow = resolve)))
      .mockResolvedValueOnce({ ...emptyPage, content: [product(2, 'Giày mới')], totalElements: 1 });
    renderWithContext(<ProductListPage />);
    expect(await screen.findByText('Lỗi tải lần đầu')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Tìm sản phẩm theo tên'), 'a');
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    await userEvent.clear(screen.getByLabelText('Tìm sản phẩm theo tên'));
    await userEvent.type(screen.getByLabelText('Tìm sản phẩm theo tên'), 'giày');
    await userEvent.selectOptions(
      screen.getByLabelText('Lọc theo tình trạng bán'),
      'Gồm cả ngừng bán'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(await screen.findByText('Giày mới')).toBeInTheDocument();
    expect(productAdminApi.searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ keyword: 'giày', includeDeleted: true })
    );
    expect(screen.queryByText('Lỗi tải lần đầu')).not.toBeInTheDocument();

    resolveSlow({ ...emptyPage, content: [product(1, 'Kết quả cũ')], totalElements: 1 });
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText('Kết quả cũ')).not.toBeInTheDocument();
    expect(screen.getByText('Giày mới')).toBeInTheDocument();
  });

  it('ngừng bán sản phẩm xong thì báo và tải lại danh sách', async () => {
    vi.mocked(productAdminApi.deleteProduct).mockResolvedValue();
    vi.mocked(productAdminApi.searchProducts).mockResolvedValue({
      ...emptyPage,
      content: [product(2, 'Giày mới')],
      totalElements: 1,
    });
    renderWithContext(<ProductListPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Xóa' }));
    await answerConfirm('Ngừng bán');
    expect(productAdminApi.deleteProduct).toHaveBeenCalledWith(2);
    expect(await screen.findByRole('status')).toHaveTextContent('Đã ngừng bán "Giày mới"');
    expect(productAdminApi.searchProducts).toHaveBeenCalledTimes(2);
  });

  it('nút sửa, xóa là biểu tượng có tên; STT nối tiếp; trang trống thì lùi lại', async () => {
    let deleted = false;
    vi.mocked(productAdminApi.deleteProduct).mockImplementation(async () => {
      deleted = true;
    });
    vi.mocked(productAdminApi.searchProducts).mockImplementation(async ({ page }) => {
      if (page === 0) {
        const totalPages = deleted ? 1 : 2;
        return { content: [product(1, 'Áo đầu')], page, totalPages, totalElements: 21 };
      }
      const content = deleted ? [] : [product(2, 'Áo cuối')];
      return { content, page, totalPages: deleted ? 1 : 2, totalElements: 21 };
    });
    renderWithContext(<ProductListPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Sau ›' }));
    const row = (await screen.findByText('Áo cuối')).closest('tr');
    expect(row.cells[0]).toHaveTextContent(/^21$/);
    const edit = screen.getByRole('link', { name: 'Sửa' });
    expect(edit).toHaveAttribute('href', '/products/2');
    expect(edit.querySelector('svg')).not.toBeNull();
    expect(edit).toHaveTextContent('');

    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await answerConfirm('Ngừng bán');
    expect(await screen.findByText('Áo đầu')).toBeInTheDocument();
  });
});
