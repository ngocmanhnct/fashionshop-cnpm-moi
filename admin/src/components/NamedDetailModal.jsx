import { useApiData } from '../hooks/useApiData';
import { t } from '../i18n';
import { formatNumber, formatPriceRange } from '../services/format';
import DetailModal from './DetailModal';

/**
 * Hộp xem chi tiết danh mục, thương hiệu: số sản phẩm đang bán và vài sản phẩm bán chạy.
 * loadProducts(id) trả về trang sản phẩm đầu; onEdit mở hộp đổi tên.
 */
function NamedDetailModal({ item, noun, loadProducts, onEdit, onClose }) {
  const request = useApiData(String(item.id), loadProducts);
  const products = request.data;
  return (
    <DetailModal
      title={item.name}
      request={request}
      onClose={onClose}
      actions={
        <button type="button" className="btn btn-primary" onClick={onEdit}>
          {t('catalog.edit', { noun })}
        </button>
      }
    >
      {products && (
        <>
          <dl className="info-grid">
            <dt>{t('catalog.id', { noun })}</dt>
            <dd>{item.id}</dd>
            <dt>{t('catalog.productsOnSale')}</dt>
            <dd>{formatNumber(products.totalElements)}</dd>
          </dl>
          {products.content.length > 0 && (
            <>
              <h3>{t('catalog.popularProducts')}</h3>
              <ul className="order-lines">
                {products.content.map((p) => (
                  <li key={p.id} className="order-line">
                    <span>{p.name}</span>
                    <strong>{formatPriceRange(p.minPrice, p.maxPrice)}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </DetailModal>
  );
}

export default NamedDetailModal;
