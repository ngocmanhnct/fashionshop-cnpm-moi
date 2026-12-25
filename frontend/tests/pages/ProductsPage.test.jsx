import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProductsPage from '../../src/pages/ProductsPage';
import * as catalogApi from '../../src/services/catalogApi';
import * as productApi from '../../src/services/productApi';
import { renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/productApi');
vi.mock('../../src/services/catalogApi');

const product = (id, name) => ({ id, name, minPrice: 100000, maxPrice: 100000, inStock: true });
const page = (content, extra = {}) => ({
  content,
  page: 0,
  totalPages: 1,
  totalElements: content.length,
  ...extra,
});

function renderPage(path = '/products') {
  return renderWithContext(<ProductsPage />, { path });
}

/** Tham số của lần gọi searchProducts gần nhất. */
const lastSearch = () => vi.mocked(productApi.searchProducts).mock.lastCall[0];

describe('ProductsPage', () => {
  beforeEach(() => {
    vi.mocked(productApi.searchProducts).mockResolvedValue(
      page([product(1, 'Balo nữ'), product(2, 'Ví nam')], { totalPages: 3, totalElements: 50 })
    );
    vi.mocked(productApi.getProductSuggestions).mockResolvedValue([product(9, 'Gợi ý 1')]);
    vi.mocked(catalogApi.getCategories).mockResolvedValue([{ id: 2, name: 'Balo' }]);
    vi.mocked(catalogApi.getBrands).mockRejectedValue(new Error('lỗi'));
  });

  it('tìm theo điều kiện trên URL và hiện kết quả', async () => {
    renderPage('/products?keyword=balo&sort=NEWEST');
    expect(screen.getByRole('heading', { name: 'Kết quả tìm kiếm cho “balo”' })).toBeTruthy();
    expect(await screen.findByText('Hiển thị 1–2 trong 50 sản phẩm')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Balo nữ/ })).toBeInTheDocument();
    expect(lastSearch()).toMatchObject({ keyword: 'balo', sort: 'NEWEST' });
    expect(screen.getByText(/Không tải được danh sách thương hiệu/)).toBeInTheDocument();
  });

  it('có lối vào khảo sát sở thích, kể cả khi không có kết quả', async () => {
    vi.mocked(productApi.searchProducts).mockResolvedValue(page([]));
    renderPage('/products?keyword=xyz');
    await screen.findByRole('heading', { name: /Không tìm thấy kết quả/ });
    expect(screen.getByRole('link', { name: 'Khảo sát sở thích' })).toHaveAttribute(
      'href',
      '/survey'
    );
  });

  it('đổi danh mục, khoảng giá thì ghi lên URL và tải lại', async () => {
    renderPage();
    await screen.findByText('Hiển thị 1–2 trong 50 sản phẩm');
    await userEvent.click(await screen.findByRole('button', { name: 'Balo & vali' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ categoryId: '2' }));
    expect(screen.getByRole('button', { name: 'Bộ lọc (1)' })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Giá thấp nhất'), '300');
    await userEvent.type(screen.getByLabelText('Giá cao nhất'), '200');
    await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(screen.getByText(/Giá thấp nhất phải nhỏ hơn/)).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Giá cao nhất'));
    await userEvent.type(screen.getByLabelText('Giá cao nhất'), '900');
    await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ minPrice: '300', maxPrice: '900' }));
  });

  it('đổi đánh giá, sắp xếp, trang thì ghi lên URL và tải lại', async () => {
    renderPage();
    await screen.findByText('Hiển thị 1–2 trong 50 sản phẩm');
    await userEvent.click(screen.getByRole('radio', { name: 'Từ 4 sao trở lên' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ minRating: '4' }));

    await userEvent.click(screen.getByRole('button', { name: 'Sắp xếp: Phổ biến' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: 'Giá tăng dần' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sắp xếp: Phổ biến' }));
    await userEvent.click(screen.getByRole('button', { name: 'Giá tăng dần' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ sort: 'PRICE_ASC' }));

    await userEvent.click(await screen.findByRole('button', { name: 'Trang sau' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ page: '1' }));
  });

  it('kéo thanh giá thì điền vào ô, kéo tới đầu mút là không giới hạn', async () => {
    renderPage('/products?minPrice=100000&maxPrice=900000');
    const low = screen.getByLabelText('Kéo chọn giá thấp nhất');
    const high = screen.getByLabelText('Kéo chọn giá cao nhất');
    fireEvent.change(low, { target: { value: '2000000' } });
    expect(screen.getByLabelText('Giá thấp nhất')).toHaveValue(900000);
    fireEvent.change(low, { target: { value: '300000' } });
    fireEvent.change(high, { target: { value: '5000000' } });
    expect(screen.getByLabelText('Giá cao nhất')).toHaveValue(null);
    await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ minPrice: '300000' }));
    expect(lastSearch()).not.toHaveProperty('maxPrice');
  });

  it('lọc được cả nhóm danh mục', async () => {
    vi.mocked(catalogApi.getCategories).mockResolvedValue([
      { id: 12, name: 'Áo khoác nam' },
      { id: 3, name: 'Áo thun nữ' },
      { id: 2, name: 'Balo' },
    ]);
    renderPage('/products?categoryId=12,3');
    const group = await screen.findByRole('button', { name: 'Áo' });
    expect(group).toHaveAttribute('aria-pressed', 'true');
    expect(lastSearch()).toMatchObject({ categoryId: '3,12' });

    await userEvent.click(screen.getByRole('button', { name: 'Áo thun nữ' }));
    await waitFor(() => expect(lastSearch()).toMatchObject({ categoryId: '3' }));
    expect(group).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Áo thun nữ' }));
    await waitFor(() => expect(lastSearch()).not.toHaveProperty('categoryId'));
  });

  it('mã danh mục không còn thì vẫn báo là đang lọc', async () => {
    renderPage('/products?categoryId=99');
    expect(await screen.findByText(/danh mục không còn: mã 99/)).toBeInTheDocument();
  });

  it('không có kết quả thì gợi ý cách thoát và sản phẩm liên quan', async () => {
    vi.mocked(productApi.searchProducts).mockResolvedValue(page([]));
    renderPage('/products?keyword=xyz&categoryId=2');
    expect(await screen.findByText('Không tìm thấy kết quả cho “xyz”')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Xóa bộ lọc' })[0]).toHaveAttribute(
      'href',
      '/products?keyword=xyz'
    );
    expect(await screen.findByRole('link', { name: /Gợi ý 1/ })).toBeInTheDocument();
    expect(productApi.getProductSuggestions).toHaveBeenCalledWith('xyz');
  });

  it('trang vượt quá số trang, tải lỗi thì cho thử lại', async () => {
    vi.mocked(productApi.searchProducts).mockResolvedValueOnce(page([], { totalElements: 5 }));
    const { unmount } = renderPage('/products?page=7');
    expect(await screen.findByRole('link', { name: 'Về trang đầu' })).toBeInTheDocument();
    unmount();

    vi.mocked(productApi.searchProducts).mockRejectedValueOnce({
      response: { data: { detail: 'Máy chủ lỗi' } },
    });
    renderPage();
    expect(await screen.findByText('Máy chủ lỗi')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Hiển thị 1–2 trong 50 sản phẩm')).toBeInTheDocument();
  });
});
