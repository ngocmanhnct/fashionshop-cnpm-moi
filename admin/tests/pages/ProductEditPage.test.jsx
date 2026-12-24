import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProductEditPage from '../../src/pages/ProductEditPage';
import * as catalogApi from '../../src/services/catalogApi';
import * as productAdminApi from '../../src/services/productAdminApi';
import { answerConfirm } from '../confirmDialog';
import { renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/catalogApi');
vi.mock('../../src/services/productAdminApi');

const PRODUCT = {
  id: 2,
  name: 'Áo thun',
  description: null,
  category: { id: 1, name: 'Áo' },
  brand: null,
  imageUrls: [],
  variationName1: 'Màu',
  variationName2: null,
  variants: [
    { id: 11, option1Value: 'Đen', option2Value: null, price: 100000, stock: 2, skuCode: 'A1' },
  ],
  deletedAt: null,
};

const renderPage = () =>
  renderWithContext(<ProductEditPage />, { path: '/products/2', route: '/products/:id' });

describe('ProductEditPage', () => {
  beforeEach(() => {
    vi.mocked(catalogApi.getCategories).mockResolvedValue([{ id: 1, name: 'Áo' }]);
    vi.mocked(catalogApi.getBrands).mockResolvedValue([]);
    vi.mocked(productAdminApi.getProduct).mockResolvedValue(PRODUCT);
  });

  it('bảng biến thể chỉ xem, sửa trong hộp thoại và giữ thông tin đang gõ dở', async () => {
    vi.mocked(productAdminApi.updateVariant)
      .mockRejectedValueOnce({
        response: { data: { detail: 'Dữ liệu sai', errors: { price: 'Giá phải lớn hơn 0' } } },
      })
      .mockResolvedValue({});
    renderPage();
    const row = (await screen.findByRole('cell', { name: 'Đen' })).closest('tr');
    expect(within(row).queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Tên sản phẩm'), ' mới');

    await userEvent.click(within(row).getByRole('button', { name: 'Sửa' }));
    const dialog = screen.getByRole('dialog', { name: 'Sửa biến thể' });
    expect(within(dialog).getByLabelText('Màu')).toHaveValue('Đen');
    await userEvent.clear(within(dialog).getByLabelText('Giá (VNĐ)'));
    await userEvent.type(within(dialog).getByLabelText('Giá (VNĐ)'), '120000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(await within(dialog).findByText('Giá phải lớn hơn 0')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(productAdminApi.updateVariant).toHaveBeenLastCalledWith(2, 11, {
      option1Value: 'Đen',
      option2Value: null,
      price: 120000,
      stock: 2,
      skuCode: 'A1',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Đã lưu biến thể');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(productAdminApi.getProduct).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText('Tên sản phẩm')).toHaveValue('Áo thun mới');
  });

  it('thêm biến thể trong hộp thoại; xóa lỗi thì báo trên trang', async () => {
    vi.mocked(productAdminApi.addVariant).mockResolvedValue({});
    vi.mocked(productAdminApi.deleteVariant).mockRejectedValue({
      response: { data: { detail: 'Biến thể đã có trong giỏ' } },
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: '+ Thêm biến thể' }));
    const dialog = screen.getByRole('dialog', { name: 'Thêm biến thể' });
    await userEvent.type(within(dialog).getByLabelText('Màu'), 'Trắng');
    await userEvent.type(within(dialog).getByLabelText('Giá (VNĐ)'), '90000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Thêm' }));
    expect(productAdminApi.addVariant).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ option1Value: 'Trắng', price: 90000, stock: 0, skuCode: null })
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Đã thêm biến thể');

    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await answerConfirm('Xóa');
    expect(await screen.findByText('Biến thể đã có trong giỏ')).toBeInTheDocument();
  });

  it('sản phẩm ngừng bán: không có nút sửa, thêm biến thể', async () => {
    vi.mocked(productAdminApi.getProduct).mockResolvedValue({
      ...PRODUCT,
      deletedAt: '2026-12-01T00:00:00',
    });
    renderPage();
    await screen.findByRole('cell', { name: 'Đen' });
    expect(screen.queryByRole('button', { name: 'Sửa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Thêm biến thể' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Tên sản phẩm')).toBeDisabled();
  });
});
