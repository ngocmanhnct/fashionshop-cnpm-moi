import { useEffect, useRef, useState } from 'react';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/errorMessage';
import { rowNumber } from '../services/paging';
import NameDialog from './NameDialog';
import Pagination from './Pagination';
import RowAction from './RowAction';

/**
 * Bảng quản lý cho loại dữ liệu chỉ có tên (danh mục, thương hiệu): xem, tìm, thêm, đổi tên, xóa.
 * Hai trang dùng chung component này, chỉ khác tiêu đề và hàm gọi API.
 */
function NamedResourceManager({ title, noun, api }) {
  const [filters, setFilters] = useState({ keyword: '', page: 0 });
  const { keyword, page } = filters;
  const {
    data,
    lastData,
    error: loadError,
    reload,
  } = useApiData(JSON.stringify(filters), (key) => api.list(JSON.parse(key)));
  const result = data ?? lastData;
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState('');
  const confirm = useConfirm();
  const showToast = useToast();
  const editInputRef = useRef(null);

  const changePage = (next) => {
    setEditingId(null);
    setFilters({ keyword, page: next });
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setEditingId(null);
    setFilters({ keyword: new FormData(event.currentTarget).get('keyword').trim(), page: 0 });
  };

  // Bấm "Sửa" thì đưa con trỏ vào ô nhập (thay cho thuộc tính autoFocus).
  useEffect(() => {
    if (editingId !== null) editInputRef.current?.focus();
  }, [editingId]);

  const run = async (action, successMessage) => {
    setError('');
    try {
      await action();
      showToast(successMessage);
      reload();
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    }
  };

  // Lỗi (vd trùng tên) để hộp thoại tự hiện.
  const handleCreate = async (name) => {
    await api.create(name);
    setAdding(false);
    setError('');
    showToast(`Đã thêm ${noun} "${name}"`);
    reload();
  };

  const handleRename = async (id) => {
    const name = editingName.trim();
    if (!name) return;
    if (await run(() => api.rename(id, name), `Đã đổi tên thành "${name}"`)) {
      setEditingId(null);
    }
  };

  const handleDelete = async (item) => {
    const title = `Xóa ${noun} "${item.name}"?`;
    if (!(await confirm({ title, confirmLabel: 'Xóa', danger: true }))) return;
    const removed = await run(() => api.remove(item.id), `Đã xóa ${noun} "${item.name}"`);
    // Vừa xóa dòng cuối cùng của trang thì lùi về trang trước.
    if (removed && page > 0 && result.content.length === 1) changePage(page - 1);
  };

  return (
    <div>
      <h1 className="visually-hidden">{title}</h1>
      <div className="list-toolbar">
        <form className="inline-form" onSubmit={handleSearch}>
          <input
            name="keyword"
            aria-label={`Tìm ${noun} theo tên`}
            placeholder="Tìm theo tên"
            defaultValue={keyword}
          />
          <button type="submit" className="btn btn-ghost">
            Tìm kiếm
          </button>
        </form>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
          + Thêm {noun}
        </button>
      </div>
      {adding && (
        <NameDialog noun={noun} onSubmit={handleCreate} onClose={() => setAdding(false)} />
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
                    {editingId === item.id ? (
                      <input
                        ref={editInputRef}
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        aria-label={`Tên ${noun}`}
                        maxLength={100}
                      />
                    ) : (
                      item.name
                    )}
                  </td>
                  <td className="actions">
                    {editingId === item.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleRename(item.id)}
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Hủy
                        </button>
                      </>
                    ) : (
                      <>
                        <RowAction
                          icon="pencil"
                          label="Sửa"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingName(item.name);
                          }}
                        />
                        <RowAction
                          icon="trash"
                          label="Xóa"
                          danger
                          onClick={() => handleDelete(item)}
                        />
                      </>
                    )}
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
