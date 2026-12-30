import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CustomerListPage from '../../src/pages/CustomerListPage';
import OrderListPage from '../../src/pages/OrderListPage';
import ProductListPage from '../../src/pages/ProductListPage';
import * as catalogApi from '../../src/services/catalogApi';
import * as customerAdminApi from '../../src/services/customerAdminApi';
import * as orderAdminApi from '../../src/services/orderAdminApi';
import * as productAdminApi from '../../src/services/productAdminApi';
import { answerConfirm } from '../confirmDialog';
import { renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/customerAdminApi');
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
    vi.mocked(catalogApi.getBrands).mockResolvedValue([]);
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
    expect(select).toHaveValue('Hoàn tiền thất bại');
    await userEvent.click(select);
    await userEvent.click(screen.getByRole('option', { name: 'Chờ xử lý' }));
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

  it('đơn hàng: nút chổi bỏ mọi bộ lọc trên URL, về trang 1', async () => {
    renderWithContext(<OrderListPage />, { path: '/orders?status=PENDING&keyword=lan&page=2' });
    expect(screen.getByLabelText(/^Tìm đơn/)).toHaveValue('lan');
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));
    await waitFor(() =>
      expect(orderAdminApi.searchOrders).toHaveBeenLastCalledWith({
        status: '',
        refundStatus: '',
        keyword: '',
        page: 0,
      })
    );
    expect(screen.getByLabelText(/^Tìm đơn/)).toHaveValue('');
    expect(screen.getByLabelText('Lọc theo trạng thái')).toHaveValue('Tất cả trạng thái');
  });

  it('đơn hàng: nút tải lại lấy danh sách mới, giữ nguyên bộ lọc và trang', async () => {
    renderWithContext(<OrderListPage />, { path: '/orders?status=PENDING&keyword=lan&page=2' });
    const button = screen.getByRole('button', { name: 'Tải lại' });
    await waitFor(() => expect(button).toBeEnabled());
    vi.mocked(orderAdminApi.searchOrders).mockClear();
    await userEvent.click(button);
    await waitFor(() => expect(button).toBeEnabled());
    expect(orderAdminApi.searchOrders).toHaveBeenCalledExactlyOnceWith({
      status: 'PENDING',
      refundStatus: '',
      keyword: 'lan',
      page: 1,
    });
  });

  it('khách hàng: nút chổi bỏ từ khóa và nhóm đang lọc', async () => {
    vi.mocked(customerAdminApi.getSegments).mockResolvedValue({
      segments: [{ code: 'VIP', name: 'Khách VIP' }],
    });
    vi.mocked(customerAdminApi.searchCustomers).mockResolvedValue(emptyPage);
    renderWithContext(<CustomerListPage />, { path: '/customers?keyword=lan&segment=VIP&page=2' });
    await waitFor(() =>
      expect(screen.getByLabelText('Lọc theo nhóm khách')).toHaveValue('Khách VIP')
    );
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));
    await waitFor(() =>
      expect(customerAdminApi.searchCustomers).toHaveBeenLastCalledWith({
        keyword: '',
        segment: '',
        page: 0,
      })
    );
    expect(screen.getByLabelText(/^Tìm khách/)).toHaveValue('');
    expect(screen.getByLabelText('Lọc theo nhóm khách')).toHaveValue('Tất cả nhóm');
  });

  it('sản phẩm: nút chổi đưa mọi ô lọc về mặc định, xóa cả chữ chưa bấm tìm', async () => {
    vi.mocked(catalogApi.getCategories).mockResolvedValue([{ id: 5, name: 'Giày' }]);
    vi.mocked(catalogApi.getBrands).mockResolvedValue([{ id: 4, name: 'Nike' }]);
    vi.mocked(productAdminApi.searchProducts).mockImplementation(async ({ page }) => ({
      content: [product(1, 'Giày mới')],
      page,
      totalPages: 2,
      totalElements: 21,
    }));
    renderWithContext(<ProductListPage />);
    const keyword = () => screen.getByLabelText('Tìm sản phẩm theo tên');
    const category = () => screen.getByLabelText('Lọc theo danh mục');
    const brand = () => screen.getByLabelText('Lọc theo thương hiệu');
    const selling = () => screen.getByLabelText('Lọc theo tình trạng bán');
    await userEvent.type(keyword(), 'giày');
    await userEvent.click(category());
    await userEvent.click(await screen.findByRole('option', { name: 'Giày' }));
    await userEvent.click(brand());
    await userEvent.click(await screen.findByRole('option', { name: 'Nike' }));
    await userEvent.click(selling());
    await userEvent.click(screen.getByRole('option', { name: 'Gồm cả ngừng bán' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Trang sau' }));
    await waitFor(() =>
      expect(productAdminApi.searchProducts).toHaveBeenLastCalledWith({
        keyword: 'giày',
        categoryId: '5',
        brandId: '4',
        includeDeleted: true,
        sort: '',
        page: 1,
      })
    );

    const reset = screen.getByRole('button', { name: 'Đặt lại bộ lọc' });
    await userEvent.click(reset);
    await waitFor(() =>
      expect(productAdminApi.searchProducts).toHaveBeenLastCalledWith({
        keyword: '',
        categoryId: '',
        brandId: '',
        includeDeleted: false,
        sort: '',
        page: 0,
      })
    );
    expect(keyword()).toHaveValue('');
    expect(category()).toHaveValue('Tất cả danh mục');
    expect(brand()).toHaveValue('Tất cả thương hiệu');
    expect(selling()).toHaveValue('Đang bán');
    expect(reset).toHaveFocus();

    await userEvent.type(keyword(), 'gõ dở');
    await userEvent.click(reset);
    expect(keyword()).toHaveValue('');
  });

  it('sản phẩm: bấm tiêu đề Giá, Tồn kho để xếp tăng, giảm rồi về mặc định', async () => {
    vi.mocked(productAdminApi.searchProducts).mockImplementation(async ({ page }) => ({
      content: [product(1, 'Giày mới')],
      page,
      totalPages: 2,
      totalElements: 21,
    }));
    renderWithContext(<ProductListPage />);
    const header = (name) => screen.getByRole('columnheader', { name });
    const press = (name) => userEvent.click(screen.getByRole('button', { name }));
    const expectLoaded = (params) =>
      waitFor(() =>
        expect(productAdminApi.searchProducts).toHaveBeenLastCalledWith(
          expect.objectContaining(params)
        )
      );
    await screen.findByText('Giày mới');
    expect(header('Giá')).toHaveAttribute('aria-sort', 'none');

    await userEvent.type(screen.getByLabelText('Tìm sản phẩm theo tên'), 'giày');
    await press('Tìm kiếm');
    await press('Trang sau');
    await expectLoaded({ page: 1, sort: '' });

    // Đổi cách xếp: về trang 1, giữ bộ lọc.
    await press('Giá');
    await expectLoaded({ keyword: 'giày', page: 0, sort: 'PRICE_ASC' });
    expect(header('Giá')).toHaveAttribute('aria-sort', 'ascending');
    await press('Giá');
    await expectLoaded({ sort: 'PRICE_DESC' });
    expect(header('Giá')).toHaveAttribute('aria-sort', 'descending');

    // Mỗi lúc 1 cột; tìm lại vẫn giữ cách xếp.
    await press('Tồn kho');
    await expectLoaded({ sort: 'STOCK_ASC' });
    expect(header('Giá')).toHaveAttribute('aria-sort', 'none');
    await press('Tìm kiếm');
    await expectLoaded({ keyword: 'giày', sort: 'STOCK_ASC' });
    await press('Tồn kho');
    await press('Tồn kho');
    await expectLoaded({ sort: '' });
    expect(header('Tồn kho')).toHaveAttribute('aria-sort', 'none');

    await press('Giá');
    await press('Đặt lại bộ lọc');
    await expectLoaded({ keyword: '', page: 0, sort: '' });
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
    await userEvent.click(screen.getByLabelText('Lọc theo tình trạng bán'));
    await userEvent.click(screen.getByRole('option', { name: 'Gồm cả ngừng bán' }));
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

  it('bấm tên sản phẩm mở hộp chi tiết chỉ xem, có liên kết sang trang sửa', async () => {
    vi.mocked(productAdminApi.searchProducts).mockResolvedValue({
      ...emptyPage,
      content: [product(2, 'Giày mới')],
    });
    vi.mocked(productAdminApi.getProduct).mockResolvedValue({
      id: 2,
      name: 'Giày mới',
      description: 'Đế êm',
      category: { id: 1, name: 'Giày' },
      brand: null,
      imageUrls: [],
      variationName1: 'Màu',
      variationName2: null,
      variants: [
        { id: 1, option1Value: 'Đen', option2Value: null, price: 100000, stock: 2, skuCode: 'S1' },
        { id: 2, option1Value: 'Đỏ', option2Value: null, price: 150000, stock: 1, skuCode: null },
      ],
      deletedAt: null,
      updatedAt: '2026-12-01T08:00:00',
    });
    renderWithContext(<ProductListPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Giày mới' }));
    const dialog = await screen.findByRole('dialog', { name: 'Giày mới' });
    expect(await within(dialog).findByText('Đế êm')).toBeInTheDocument();
    expect(within(dialog).getByRole('cell', { name: 'Đen' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Sửa sản phẩm' })).toHaveAttribute(
      'href',
      '/products/2'
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('đơn hàng: bấm mã mở hộp chi tiết, nút xử lý chỉ có ở đơn còn việc', async () => {
    const row = (id, status) => ({
      id,
      status,
      paymentMethod: 'COD',
      createdAt: '2026-12-01T08:00:00',
      customerName: 'Lan',
      totalQuantity: 1,
      total: 130000,
    });
    vi.mocked(orderAdminApi.searchOrders).mockResolvedValue({
      ...emptyPage,
      content: [row(8, 'PENDING'), row(7, 'DELIVERED')],
    });
    vi.mocked(orderAdminApi.getAdminOrder).mockResolvedValue({
      order: {
        ...row(7, 'DELIVERED'),
        updatedAt: '2026-12-02T08:00:00',
        recipientName: 'Lan',
        phone: '0901234567',
        addressDetail: 'Thủ Đức',
        items: [
          { variantId: 1, productId: 3, productName: 'Balo', unitPrice: 100000, quantity: 1 },
        ],
        subtotal: 100000,
        shippingFee: 30000,
        discount: 0,
      },
      customerId: 4,
      customerName: 'Lan',
      customerEmail: 'lan@example.com',
    });
    renderWithContext(<OrderListPage />, { path: '/orders' });
    await userEvent.click(await screen.findByRole('button', { name: '#7' }));
    const dialog = screen.getByRole('dialog', { name: 'Đơn #7' });
    expect(await within(dialog).findByText('Balo')).toBeInTheDocument();
    expect(within(dialog).queryByRole('link', { name: 'Xử lý đơn' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: 'Xử lý đơn' });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/orders/8']);
  });

  it('khách hàng: bấm tên mở hộp chi tiết; tải lỗi thì thử lại được', async () => {
    vi.mocked(customerAdminApi.getSegments).mockResolvedValue({ segments: [] });
    vi.mocked(customerAdminApi.searchCustomers).mockResolvedValue({
      ...emptyPage,
      content: [{ id: 9, fullName: 'Nguyễn Lan', email: 'lan@example.com', orderCount: 2 }],
    });
    vi.mocked(customerAdminApi.getCustomer)
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValue({
        id: 9,
        fullName: 'Nguyễn Lan',
        email: 'lan@example.com',
        createdAt: '2026-12-01T08:00:00',
        avatarUrl: '/api/avatars/aa',
        gender: 'FEMALE',
        birthdate: '2004-05-01',
        orderCount: 2,
        deliveredOrderCount: 1,
        deliveredTotal: 130000,
        segment: null,
      });
    renderWithContext(<CustomerListPage />, { path: '/customers' });
    await userEvent.click(await screen.findByRole('button', { name: 'Nguyễn Lan' }));
    const dialog = screen.getByRole('dialog');
    expect(await within(dialog).findByText('Không tải được chi tiết')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Thử lại' }));
    expect(await within(dialog).findByText('01/05/2004')).toBeInTheDocument();
    // Ảnh đại diện của khách: chỉ xem, không có nút đổi.
    expect(dialog.querySelector('.account-avatar img')).toHaveAttribute(
      'src',
      'http://localhost:8080/api/avatars/aa'
    );
    expect(within(dialog).queryByRole('button', { name: 'Đổi ảnh' })).toBeNull();
    expect(within(dialog).getByRole('link', { name: 'Xem lịch sử đơn hàng' })).toHaveAttribute(
      'href',
      '/customers/9'
    );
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
    await userEvent.click(await screen.findByRole('button', { name: 'Trang sau' }));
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
