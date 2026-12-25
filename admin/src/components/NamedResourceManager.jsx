import { useState } from 'react';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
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
    finish(t('catalog.added', { noun, name }));
  };

  const handleRename = async (name) => {
    await api.rename(dialog.item.id, name);
    finish(t('catalog.renamed', { name }));
  };

  const handleDelete = async (item) => {
    const title = t('catalog.deleteQuestion', { noun, name: item.name });
    if (!(await confirm({ title, confirmLabel: t('common.delete'), danger: true }))) return;
    setError('');
    try {
      await api.remove(item.id);
      showToast(t('catalog.deleted', { noun, name: item.name }));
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
            aria-label={t('catalog.search', { noun })}
            placeholder={t('common.searchByName')}
            defaultValue={keyword}
          />
        </SearchForm>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setDialog({ mode: 'add' })}
        >
          {t('catalog.addNew', { noun })}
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
          <p>{getErrorMessage(loadError, t('catalog.listError', { noun }))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {!result && !loadError && <p className="muted">{t('common.loading')}</p>}

      {result && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th className="stt">{t('common.index')}</th>
                <th>{t('common.name')}</th>
                <th className="actions">{t('common.actions')}</th>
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
                      label={t('common.edit')}
                      onClick={() => setDialog({ mode: 'edit', item })}
                    />
                    <RowAction
                      icon="trash"
                      label={t('common.delete')}
                      danger
                      onClick={() => handleDelete(item)}
                    />
                  </td>
                </tr>
              ))}
              {result.totalElements === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    {keyword ? t('catalog.noMatch', { noun }) : t('catalog.empty', { noun })}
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
