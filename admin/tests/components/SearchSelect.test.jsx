import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SearchSelect from '../../src/components/SearchSelect';

const CATEGORIES = [
  { id: 1, name: 'Áo khoác nam' },
  { id: 2, name: 'Đồ bơi nữ' },
  { id: 3, name: 'Giày boots nữ' },
  { id: 4, name: 'Giày cao gót nữ' },
  { id: 5, name: 'Giày tây nam' },
];

/** Vẽ ô chọn trong 1 form; submitted nhận giá trị categoryId mỗi lần form được gửi. */
function renderSelect(props = {}) {
  const submitted = vi.fn();
  const handleSubmit = (event) => {
    event.preventDefault();
    submitted(new FormData(event.currentTarget).get('categoryId'));
  };
  render(
    <form onSubmit={handleSubmit}>
      <SearchSelect
        name="categoryId"
        label="Danh mục"
        allLabel="Tất cả danh mục"
        options={CATEGORIES}
        {...props}
      />
      <button type="submit">Tìm</button>
    </form>
  );
  return { submitted, submit: () => userEvent.click(screen.getByRole('button', { name: 'Tìm' })) };
}

const box = () => screen.getByRole('combobox', { name: 'Danh mục' });
const names = () => screen.queryAllByRole('option').map((option) => option.textContent);

describe('SearchSelect', () => {
  it('bấm vào thì sổ cả danh sách, đánh dấu mục đang chọn; bấm lần nữa thì đóng', async () => {
    renderSelect({ defaultValue: '5' });
    expect(box()).toHaveValue('Giày tây nam');
    expect(names()).toEqual([]);

    await userEvent.click(box());
    expect(names()).toEqual(['Tất cả danh mục', ...CATEGORIES.map((c) => c.name)]);
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('Giày tây nam');

    await userEvent.click(box());
    expect(names()).toEqual([]);
  });

  it('gõ tới đâu danh sách lọc tới đó, không cần dấu, các từ không cần liền nhau', async () => {
    renderSelect();
    await userEvent.click(box());
    await userEvent.keyboard('giay');
    expect(names()).toEqual(['Giày boots nữ', 'Giày cao gót nữ', 'Giày tây nam']);
    await userEvent.keyboard(' nu');
    expect(names()).toEqual(['Giày boots nữ', 'Giày cao gót nữ']);

    await userEvent.clear(box());
    expect(names()).toHaveLength(6);
    await userEvent.keyboard('do');
    expect(names()).toEqual(['Đồ bơi nữ']);
    await userEvent.clear(box());
    await userEvent.keyboard('ÁO');
    expect(names()).toEqual(['Áo khoác nam']);
  });

  it('bấm chọn 1 mục thì ô hiện tên và form gửi mã của mục đó, chọn "Tất cả" thì gửi rỗng', async () => {
    const { submitted, submit } = renderSelect();
    await userEvent.click(box());
    await userEvent.keyboard('boi');
    await userEvent.click(screen.getByRole('option', { name: 'Đồ bơi nữ' }));
    expect(box()).toHaveValue('Đồ bơi nữ');
    expect(names()).toEqual([]);
    await submit();
    expect(submitted).toHaveBeenLastCalledWith('2');

    await userEvent.click(box());
    await userEvent.click(screen.getByRole('option', { name: 'Tất cả danh mục' }));
    await submit();
    expect(submitted).toHaveBeenLastCalledWith('');
  });

  it('chọn bằng bàn phím: Enter lúc đang mở chỉ chọn mục, Enter lúc đã đóng mới gửi form', async () => {
    const { submitted } = renderSelect();
    await userEvent.tab();
    expect(names()).toEqual([]);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{Enter}');
    expect(box()).toHaveValue('Áo khoác nam');
    expect(submitted).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    expect(submitted).toHaveBeenLastCalledWith('1');
  });

  it('không có mục nào khớp thì báo, Enter không chọn gì và không gửi form', async () => {
    const { submitted } = renderSelect({ defaultValue: '1' });
    await userEvent.click(box());
    await userEvent.keyboard('xyz{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Không tìm thấy');
    expect(submitted).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(box()).toHaveValue('Áo khoác nam');
  });

  it('gõ dở rồi rời ô thì trở về mục đã chọn', async () => {
    const { submitted, submit } = renderSelect({ defaultValue: '1' });
    await userEvent.click(box());
    await userEvent.keyboard('giay');
    await submit();
    expect(box()).toHaveValue('Áo khoác nam');
    expect(names()).toEqual([]);
    expect(submitted).toHaveBeenLastCalledWith('1');
  });
});
