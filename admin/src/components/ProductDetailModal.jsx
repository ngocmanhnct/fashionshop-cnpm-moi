import { Link } from 'react-router';
import { useApiData } from '../hooks/useApiData';
import { formatNumber, formatPrice, formatPriceRange } from '../services/format';
import { formatDateTime } from '../services/orderLabels';
import { getProduct } from '../services/productAdminApi';
import { variationNamesOf } from '../services/productForm';
import { imageUrl } from '../services/shopUrl';
import DetailModal from './DetailModal';

/** Hộp xem chi tiết sản phẩm: ảnh, thông tin chung, mô tả và các biến thể. */
function ProductDetailModal({ id, onClose }) {
  const request = useApiData(String(id), getProduct);
  const product = request.data;
  const deleted = Boolean(product?.deletedAt);
  return (
    <DetailModal
      title={product?.name ?? 'Chi tiết sản phẩm'}
      badge={deleted && <span className="badge">Ngừng bán</span>}
      request={request}
      onClose={onClose}
      actions={
        product &&
        !deleted && (
          <Link to={`/products/${id}`} className="btn btn-primary">
            Sửa sản phẩm
          </Link>
        )
      }
    >
      {product && <ProductDetail product={product} />}
    </DetailModal>
  );
}

function ProductDetail({ product }) {
  const { variants } = product;
  const variationNames = variationNamesOf(product);
  const prices = variants.map((v) => v.price);
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  return (
    <>
      {product.imageUrls.length > 0 && (
        <div className="detail-images">
          {product.imageUrls.map((url) => (
            <img key={url} src={imageUrl(url)} alt="" />
          ))}
        </div>
      )}
      <dl className="info-grid">
        <dt>Danh mục</dt>
        <dd>{product.category.name}</dd>
        <dt>Thương hiệu</dt>
        <dd>{product.brand?.name ?? '—'}</dd>
        <dt>Giá</dt>
        <dd>
          {prices.length > 0 ? formatPriceRange(Math.min(...prices), Math.max(...prices)) : '—'}
        </dd>
        <dt>Tồn kho</dt>
        <dd>{formatNumber(totalStock)}</dd>
        <dt>Cập nhật</dt>
        <dd>{formatDateTime(product.updatedAt)}</dd>
      </dl>
      {product.description && (
        <>
          <h3>Mô tả</h3>
          <p className="detail-text">{product.description}</p>
        </>
      )}
      <h3>Biến thể ({variants.length})</h3>
      <div className="table-scroll">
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
            </tr>
          </thead>
          <tbody>
            {variants.map((v, index) => (
              <tr key={v.id}>
                <td className="stt">{index + 1}</td>
                {variationNames.length >= 1 && <td>{v.option1Value}</td>}
                {variationNames.length >= 2 && <td>{v.option2Value}</td>}
                <td>{formatPrice(v.price)}</td>
                <td>{formatNumber(v.stock)}</td>
                <td>{v.skuCode || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default ProductDetailModal;
