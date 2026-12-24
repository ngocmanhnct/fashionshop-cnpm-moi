import { useState } from 'react';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/errorMessage';
import { addVariant, deleteVariant, updateVariant } from '../services/productAdminApi';
import { PAGE_SIZE, rowNumber } from '../services/paging';
import {
  EMPTY_VARIANT,
  toVariantForm,
  toVariantPayload,
  variantLabel,
} from '../services/variantForm';
import Pagination from './Pagination';
import RowAction from './RowAction';
import VariantInputs from './VariantInputs';

/**
 * Bảng biến thể của sản phẩm đã có: mỗi dòng lưu hoặc xóa riêng (gọi API biến thể), cộng 1 dòng
 * trống ở cuối để thêm biến thể mới. Mỗi tầng phân loại (variationNames) là một cột; sản phẩm
 * không có phân loại có đúng 1 biến thể nên không có dòng thêm. Sau mỗi thao tác thành công thì
 * gọi onChanged để tải lại.
 */
function VariantManager({ productId, variationNames, variants, readOnly, onChanged }) {
  const variationCount = variationNames.length;
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(variants.map((v) => [v.id, toVariantForm(v)]))
  );
  const [newVariant, setNewVariant] = useState(EMPTY_VARIANT);
  const [selectedPage, setPage] = useState(0);
  const [error, setError] = useState('');
  const confirm = useConfirm();
  const showToast = useToast();

  // API trả đủ biến thể kèm sản phẩm nên chia trang tại đây; xóa bớt thì không đứng ở trang trống.
  const totalPages = Math.ceil(variants.length / PAGE_SIZE);
  const page = Math.min(selectedPage, Math.max(0, totalPages - 1));
  const pageVariants = variants.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const run = async (action, successMessage) => {
    setError('');
    try {
      await action();
      showToast(successMessage);
      onChanged();
      return true;
    } catch (err) {
      const fieldErrors = Object.values(err.response?.data?.errors || {});
      setError([getErrorMessage(err), ...fieldErrors].join('. '));
      return false;
    }
  };

  const handleSave = (variantId) =>
    run(
      () =>
        updateVariant(productId, variantId, toVariantPayload(drafts[variantId], variationCount)),
      'Đã lưu biến thể'
    );

  const handleDelete = async (variant) => {
    const title = `Xóa biến thể ${variantLabel(variant)}?`;
    if (!(await confirm({ title, confirmLabel: 'Xóa', danger: true }))) return;
    await run(() => deleteVariant(productId, variant.id), 'Đã xóa biến thể');
  };

  const handleAdd = async () => {
    const payload = toVariantPayload(newVariant, variationCount);
    if (await run(() => addVariant(productId, payload), 'Đã thêm biến thể')) {
      setNewVariant(EMPTY_VARIANT);
    }
  };

  return (
    <div>
      <h2>Biến thể</h2>
      {error && <p className="alert alert-error">{error}</p>}
      <table className="table table-inputs">
        <thead>
          <tr>
            <th className="stt">STT</th>
            {variationNames.map((name) => (
              <th key={name}>{name}</th>
            ))}
            <th>Giá (VNĐ)</th>
            <th>Tồn kho</th>
            <th>Mã SKU</th>
            {!readOnly && <th className="actions">Thao tác</th>}
          </tr>
        </thead>
        <tbody>
          {pageVariants.map((v, index) => (
            <tr key={v.id}>
              <td className="stt">{rowNumber(page, index)}</td>
              <VariantInputs
                variant={drafts[v.id] ?? toVariantForm(v)}
                variationCount={variationCount}
                onChange={(draft) => setDrafts({ ...drafts, [v.id]: draft })}
                disabled={readOnly}
              />
              {!readOnly && (
                <td className="actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSave(v.id)}
                  >
                    Lưu
                  </button>
                  {variationCount > 0 && (
                    <RowAction icon="trash" label="Xóa" danger onClick={() => handleDelete(v)} />
                  )}
                </td>
              )}
            </tr>
          ))}
          {!readOnly && variationCount > 0 && (
            <tr className="row-new">
              <td className="stt" />
              <VariantInputs
                variant={newVariant}
                variationCount={variationCount}
                onChange={setNewVariant}
              />
              <td className="actions">
                <button type="button" className="btn btn-ghost" onClick={handleAdd}>
                  + Thêm
                </button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}

export default VariantManager;
