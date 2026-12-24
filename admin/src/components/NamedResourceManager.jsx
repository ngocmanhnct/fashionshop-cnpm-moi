import { useState } from 'react';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/errorMessage';
import { rowNumber } from '../services/paging';
import NamedDetailModal from './NamedDetailModal';
import NameDialog from './NameDialog';
import Pagination from './Pagination';
import RowAction from './RowAction';
import SearchForm from './SearchForm';

const DEFAULT_FILTERS = { keyword: '', page: 0 };

/**
 * Bảng quản lý cho loại dữ liệu chỉ có tên (danh mục, thương hiệu): tìm, thêm, xem, đổi tên, xóa.
 * Bấm tên mở hộp chi tiết, thêm và đổi tên cũng trong hộp thoại. Hai trang dùng chung component này,
 * chỉ khác tiêu đề và hàm gọi API; loadProducts(id) tải vài sản phẩm của mục cho hộp chi tiết.
 */
function NamedResourceManager({ title, noun, api, loadProducts }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { keyword, page } = filters;
  const {
    data,
    lastData,
    error: loadError,
    reload,
  } = useApiData(JSON.stringify(filters), (key) => api.list(JSON.parse(key)));
  const result = data ?? lastData;
  // Hộp thoại đang mở: { mode: 'add' | 'view' | 'edit', item }, null là không mở.
  const [dialog, setDialog] = useState(null);
  const closeDialog = () => setDialog(null);
  const [error, setError] = useState('');
  const confirm = useConfirm();
  const showToast = useToast();

  const changePage = (next) => setFilters({ keyword, page: next });

  const handleSearch = (event) => {
    event.preventDefault();
    setFilters({ keyword: new FormData(event.currentTarget).get('keyword').trim(), page: 0 });
  };

  // Lỗi (vd trùng tên) để hộp thoại tự hiện.
  const finish = (message) => {
    closeDialog();
    setError('');
    showToast(message);
    reload();
  };

  const handleCreate = async (name) => {
    await api.create(name);
    finish(`Đã thêm ${noun} "${name}"`);
  };

  const handleRename = async (name) => {
    await api.rename(dialog.item.id, name);
    finish(`Đã đổi tên thành "${name}"`);
  };

  const handleDelete = async (item) => {
    const title = `Xóa ${noun} "${item.name}"?`;
    if (!(await confirm({ title, confirmLabel: 'Xóa', danger: true }))) return;
    setError('');
    try {
      await api.remove(item.id);
      showToast(`Đã xóa ${noun} "${item.name}"`);
      // Vừa xóa dòng cuối cùng của trang thì lùi về trang trước.
      if (page > 0 && result.content.length === 1) changePage(page - 1);
      else reload();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <h1 className="visually-hidden">{title}</h1>
      <div className="list-toolbar">
        <SearchForm onSubmit={handleSearch} onReset={() => setFilters(DEFAULT_FILTERS)}>
          <input
            name="keyword"
            aria-label={`Tìm ${noun} theo tên`}
            placeholder="Tìm theo tên"
            defaultValue={keyword}
          />
        </SearchForm>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setDialog({ mode: 'add' })}
        >
          + Thêm {noun}
        </button>
      </div>
      {dialog?.mode === 'view' && (
        <NamedDetailModal
          item={dialog.item}
          noun={noun}
          loadProducts={loadProducts}
          onEdit={() => setDialog({ mode: 'edit', item: dialog.item })}
          onClose={closeDialog}
        />
      )}
      {(dialog?.mode === 'add' || dialog?.mode === 'edit') && (
        <NameDialog
          noun={noun}
          item={dialog.item}
          onSubmit={dialog.mode === 'add' ? handleCreate : handleRename}
          onClose={closeDialog}
        />
      )}
      {error && <p className="alert alert-error">{error}</p>}
      {loadError && (
        <div className="alert alert-error">
          <p>{getErrorMessage(loadError, `Không tải được danh sách ${noun}`)}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Thử lại
          </button>
        </div>
      )}
      {!result && !loadError && <p className="muted">Đang tải...</p>}

      {result && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th className="stt">STT</th>
                <th>Tên</th>
                <th className="actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {result.content.map((item, index) => (
                <tr key={item.id}>
                  <td className="stt">{rowNumber(result.page, index)}</td>
                  <td>
                    <button
                      type="button"
                      className="link-button"
                      aria-haspopup="dialog"
                      onClick={() => setDialog({ mode: 'view', item })}
                    >
                      {item.name}
                    </button>
                  </td>
                  <td className="actions">
                    <RowAction
                      icon="pencil"
                      label="Sửa"
                      onClick={() => setDialog({ mode: 'edit', item })}
                    />
                    <RowAction icon="trash" label="Xóa" danger onClick={() => handleDelete(item)} />
                  </td>
                </tr>
              ))}
              {result.totalElements === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    {keyword ? `Không có ${noun} nào khớp.` : `Chưa có ${noun} nào.`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={changePage} />
        </>
      )}
    </div>
  );
}

export default NamedResourceManager;
