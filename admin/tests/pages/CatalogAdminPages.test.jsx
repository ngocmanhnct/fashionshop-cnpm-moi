import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BrandAdminPage from '../../src/pages/BrandAdminPage';
import CategoryAdminPage from '../../src/pages/CategoryAdminPage';
import { brandAdminApi, categoryAdminApi } from '../../src/services/adminCatalogApi';
import * as catalogApi from '../../src/services/catalogApi';
import { answerConfirm } from '../confirmDialog';
import { renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/adminCatalogApi');
vi.mock('../../src/services/catalogApi');

const pageOf = (content, page = 0, totalElements = content.length) => ({
  content,
  page,
  size: 20,
  totalElements,
  totalPages: Math.ceil(totalElements / 20),
});

const renderPage = (ui) => renderWithContext(ui);

describe('Trang quản lý danh mục, thương hiệu', () => {
  beforeEach(() => {
    vi.mocked(categoryAdminApi.list).mockResolvedValue(pageOf([{ id: 1, name: 'Balo' }]));
    vi.mocked(brandAdminApi.list).mockResolvedValue(pageOf([]));
  });

  it('thêm, đổi tên, xóa danh mục rồi tải lại danh sách', async () => {
    renderPage(<CategoryAdminPage />);
    const row = (await screen.findByRole('cell', { name: 'Balo' })).closest('tr');

    await userEvent.click(screen.getByRole('button', { name: '+ Thêm danh mục' }));
    expect(screen.getByLabelText('Tên danh mục')).toHaveFocus();
    await userEvent.type(screen.getByLabelText('Tên danh mục'), '  Ví nam ');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    expect(categoryAdminApi.create).toHaveBeenCalledWith('Ví nam');
    expect(await screen.findByText('Đã thêm danh mục "Ví nam"')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(within(row).getByRole('button', { name: 'Sửa' }));
    const dialog = screen.getByRole('dialog', { name: 'Sửa danh mục' });
    expect(within(row).queryByRole('textbox')).not.toBeInTheDocument();
    const input = within(dialog).getByRole('textbox');
    expect(input).toHaveFocus();
    expect(input).toHaveValue('Balo');
    await userEvent.clear(input);
    await userEvent.type(input, 'Balo nữ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(categoryAdminApi.rename).toHaveBeenCalledWith(1, 'Balo nữ');
    expect(await screen.findByText('Đã đổi tên thành "Balo nữ"')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(within(row).getByRole('button', { name: 'Xóa' }));
    expect(await answerConfirm('Xóa')).toContain('Xóa danh mục "Balo"?');
    expect(categoryAdminApi.remove).toHaveBeenCalledWith(1);
    await waitFor(() => expect(categoryAdminApi.list).toHaveBeenCalledTimes(4));
  });

  it('bấm tên mở hộp chi tiết kèm sản phẩm, từ đó mở được hộp sửa', async () => {
    vi.mocked(catalogApi.getPopularProducts).mockResolvedValue(
      pageOf([{ id: 9, name: 'Balo du lịch', minPrice: 200000, maxPrice: 200000 }], 0, 31)
    );
    renderPage(<CategoryAdminPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Balo' }));
    const detail = screen.getByRole('dialog', { name: 'Balo' });
    expect(await within(detail).findByText('Balo du lịch')).toBeInTheDocument();
    expect(detail).toHaveTextContent('Sản phẩm đang bán31');
    expect(catalogApi.getPopularProducts).toHaveBeenCalledWith({ categoryId: '1' });
    expect(within(detail).queryByRole('textbox')).not.toBeInTheDocument();

    await userEvent.click(within(detail).getByRole('button', { name: 'Sửa danh mục' }));
    expect(screen.getByRole('dialog', { name: 'Sửa danh mục' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lỗi xóa hiện trên trang; tên rỗng không gửi, trùng tên báo trong hộp thoại', async () => {
    vi.mocked(brandAdminApi.remove).mockRejectedValue({
      response: { data: { detail: 'Thương hiệu còn sản phẩm' } },
    });
    vi.mocked(brandAdminApi.list).mockResolvedValue(pageOf([{ id: 4, name: 'Adidas' }]));
    renderPage(<BrandAdminPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Xóa' }));
    await answerConfirm('Xóa');
    expect(await screen.findByText('Thương hiệu còn sản phẩm')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '+ Thêm thương hiệu' }));
    await userEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    expect(brandAdminApi.create).not.toHaveBeenCalled();
    expect(screen.getByText('Vui lòng nhập tên thương hiệu')).toBeInTheDocument();

    vi.mocked(brandAdminApi.create).mockRejectedValue({
      response: { data: { detail: 'Tên thương hiệu đã tồn tại' } },
    });
    await userEvent.type(screen.getByRole('textbox', { name: /^Tên thương hiệu/ }), 'Adidas');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    expect(await screen.findByText('Tên thương hiệu đã tồn tại')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('tìm theo tên thì về trang đầu; không có kết quả thì báo', async () => {
    renderPage(<CategoryAdminPage />);
    await screen.findByRole('cell', { name: 'Balo' });
    vi.mocked(categoryAdminApi.list).mockResolvedValue(pageOf([]));
    await userEvent.type(screen.getByLabelText('Tìm danh mục theo tên'), ' ví ');
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(await screen.findByText('Không có danh mục nào khớp.')).toBeInTheDocument();
    expect(categoryAdminApi.list).toHaveBeenLastCalledWith({ keyword: 'ví', page: 0 });
  });

  it('nút chổi xóa từ khóa và hiện lại cả danh sách', async () => {
    renderPage(<BrandAdminPage />);
    await userEvent.type(screen.getByLabelText('Tìm thương hiệu theo tên'), 'nike');
    await userEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(await screen.findByText('Không có thương hiệu nào khớp.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));
    expect(await screen.findByText('Chưa có thương hiệu nào.')).toBeInTheDocument();
    expect(brandAdminApi.list).toHaveBeenLastCalledWith({ keyword: '', page: 0 });
    expect(screen.getByLabelText('Tìm thương hiệu theo tên')).toHaveValue('');
  });

  it('STT đếm nối tiếp ở trang 2; xóa dòng cuối của trang thì lùi về trang trước', async () => {
    const first = Array.from({ length: 20 }, (_, i) => ({ id: i + 100, name: `Mục ${i + 1}` }));
    vi.mocked(categoryAdminApi.list).mockImplementation(async ({ page }) =>
      page === 0 ? pageOf(first, 0, 21) : pageOf([{ id: 7, name: 'Ví' }], 1, 21)
    );
    renderPage(<CategoryAdminPage />);
    const firstRow = (await screen.findByRole('cell', { name: 'Mục 1' })).closest('tr');
    expect(within(firstRow).getAllByRole('cell')[0]).toHaveTextContent(/^1$/);

    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    const row = (await screen.findByRole('cell', { name: 'Ví' })).closest('tr');
    expect(within(row).getAllByRole('cell')[0]).toHaveTextContent(/^21$/);

    await userEvent.click(within(row).getByRole('button', { name: 'Xóa' }));
    await answerConfirm('Xóa');
    expect(categoryAdminApi.remove).toHaveBeenCalledWith(7);
    expect(await screen.findByRole('cell', { name: 'Mục 1' })).toBeInTheDocument();
  });
});
