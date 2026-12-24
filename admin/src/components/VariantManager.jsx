import { useState } from 'react';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/errorMessage';
import { formatNumber, formatPrice } from '../services/format';
import { PAGE_SIZE, rowNumber } from '../services/paging';
import { addVariant, deleteVariant, updateVariant } from '../services/productAdminApi';
import { variantLabel } from '../services/variantForm';
import Pagination from './Pagination';
import RowAction from './RowAction';
import VariantDialog from './VariantDialog';

/**
 * Bảng biến thể của sản phẩm đã có. Bảng chỉ để xem; thêm, sửa từng biến thể trong hộp thoại
 * (VariantDialog), lưu ngay qua API biến thể. Mỗi tầng phân loại (variationNames) là một cột; sản
 * phẩm không có phân loại có đúng 1 biến thể nên không thêm, không xóa được. Sau mỗi thao tác thành
 * công thì gọi onChanged để tải lại.
 */
function VariantManager({ productId, variationNames, variants, readOnly, onChanged }) {
  const variationCount = variationNames.length;
  // null: không mở hộp thoại; 'new': thêm; còn lại là biến thể đang sửa.
  const [editing, setEditing] = useState(null);
  const [selectedPage, setPage] = useState(0);
  const [error, setError] = useState('');
  const confirm = useConfirm();
  const showToast = useToast();

  // API trả đủ biến thể kèm sản phẩm nên chia trang tại đây; xóa bớt thì không đứng ở trang trống.
  const totalPages = Math.ceil(variants.length / PAGE_SIZE);
  const page = Math.min(selectedPage, Math.max(0, totalPages - 1));
  const pageVariants = variants.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  // Lỗi (vd trùng phân loại, trùng SKU) để hộp thoại tự hiện.
  const handleSubmit = async (payload) => {
    if (editing === 'new') await addVariant(productId, payload);
    else await updateVariant(productId, editing.id, payload);
    showToast(editing === 'new' ? 'Đã thêm biến thể' : 'Đã lưu biến thể');
    setEditing(null);
    setError('');
    onChanged();
  };

  const handleDelete = async (variant) => {
    const title = `Xóa biến thể ${variantLabel(variant)}?`;
    if (!(await confirm({ title, confirmLabel: 'Xóa', danger: true }))) return;
    setError('');
    try {
      await deleteVariant(productId, variant.id);
      showToast('Đã xóa biến thể');
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <section className="variant-manager">
      <div className="variant-manager-head">
        <h2>Biến thể</h2>
        {!readOnly && variationCount > 0 && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
            + Thêm biến thể
          </button>
        )}
      </div>
      {editing !== null && (
        <VariantDialog
          variant={editing === 'new' ? null : editing}
          variationNames={variationNames}
          onSubmit={handleSubmit}
          onClose={() => setEditing(null)}
        />
      )}
      {error && <p className="alert alert-error">{error}</p>}
      <table className="table">
        <thead>
          <tr>
            <th className="stt">STT</th>
            {variationNames.map((name) => (
              <th key={name}>{name}</th>
            ))}
            <th>Giá</th>
            <th>Tồn kho</th>
            <th>Mã SKU</th>
            {!readOnly && <th className="actions">Thao tác</th>}
          </tr>
        </thead>
        <tbody>
          {pageVariants.map((v, index) => (
            <tr key={v.id}>
              <td className="stt">{rowNumber(page, index)}</td>
              {variationCount >= 1 && <td>{v.option1Value}</td>}
              {variationCount >= 2 && <td>{v.option2Value}</td>}
              <td>{formatPrice(v.price)}</td>
              <td>{formatNumber(v.stock)}</td>
              <td>{v.skuCode || '—'}</td>
              {!readOnly && (
                <td className="actions">
                  <RowAction icon="pencil" label="Sửa" onClick={() => setEditing(v)} />
                  {variationCount > 0 && (
                    <RowAction icon="trash" label="Xóa" danger onClick={() => handleDelete(v)} />
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </section>
  );
}

export default VariantManager;
