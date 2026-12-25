import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import DetailTrigger from '../components/DetailTrigger';
import Pagination from '../components/Pagination';
import ProductDetailModal from '../components/ProductDetailModal';
import RowAction from '../components/RowAction';
import SearchForm from '../components/SearchForm';
import SearchSelect from '../components/SearchSelect';
import SortHeader from '../components/SortHeader';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { getBrands, getCategories } from '../services/catalogApi';
import { getErrorMessage } from '../services/errorMessage';
import { formatPriceRange } from '../services/format';
import { rowNumber } from '../services/paging';
import { deleteProduct, searchProducts } from '../services/productAdminApi';
import { imageUrl } from '../services/shopUrl';

const DEFAULT_FILTERS = { keyword: '', categoryId: '', brandId: '', includeDeleted: false };

function ProductListPage() {
  const confirm = useConfirm();
  const showToast = useToast();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Tải riêng từng danh sách: một cái lỗi thì ô lọc kia vẫn dùng được.
  useEffect(() => {
    const showError = (err) => setError(getErrorMessage(err));
    getCategories().then(setCategories).catch(showError);
    getBrands().then(setBrands).catch(showError);
  }, []);

  // Bấm lọc/chuyển trang nhanh: chỉ nhận kết quả của lần tải mới nhất, tải được thì xóa lỗi cũ.
  const requestRef = useRef(0);
  const load = useCallback(() => {
    const request = ++requestRef.current;
    searchProducts({ ...filters, sort, page })
      .then((data) => {
        if (request !== requestRef.current) return;
        setError('');
        // Vừa xóa dòng cuối của trang cuối: lùi về trang cuối còn lại.
        if (page > 0 && page >= data.totalPages) setPage(Math.max(0, data.totalPages - 1));
        else setResult(data);
      })
      .catch((err) => {
        if (request === requestRef.current) setError(getErrorMessage(err));
      });
  }, [filters, sort, page]);

  useEffect(load, [load]);

  const handleSearch = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPage(0);
    setFilters({
      keyword: form.get('keyword').trim(),
      categoryId: form.get('categoryId'),
      brandId: form.get('brandId'),
      includeDeleted: form.get('includeDeleted') === 'true',
    });
  };

  const handleReset = () => {
    setPage(0);
    setSort('');
    setFilters(DEFAULT_FILTERS);
  };

  const handleSort = (nextSort) => {
    setPage(0);
    setSort(nextSort);
  };

  const handleDelete = async (product) => {
    const accepted = await confirm({
      title: t('product.stopQuestion', { name: product.name }),
      message: t('product.stopNote'),
      confirmLabel: t('product.discontinued'),
      danger: true,
    });
    if (!accepted) return;
    setError('');
    try {
      await deleteProduct(product.id);
      showToast(t('product.stopped', { name: product.name }));
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <h1 className="visually-hidden">{t('product.products')}</h1>

      <div className="list-toolbar">
        <SearchForm onSubmit={handleSearch} onReset={handleReset}>
          <input
            name="keyword"
            aria-label={t('product.search')}
            placeholder={t('common.searchByName')}
            defaultValue={filters.keyword}
          />
          <SearchSelect
            name="categoryId"
            label={t('product.filterCategory')}
            allLabel={t('product.allCategories')}
            options={categories}
            defaultValue={filters.categoryId}
          />
          <SearchSelect
            name="brandId"
            label={t('product.filterBrand')}
            allLabel={t('product.allBrands')}
            options={brands}
            defaultValue={filters.brandId}
          />
          <SearchSelect
            name="includeDeleted"
            label={t('product.filterSale')}
            options={[
              { id: 'false', name: t('product.onSale') },
              { id: 'true', name: t('product.withDiscontinued') },
            ]}
            defaultValue={filters.includeDeleted}
            searchable={false}
          />
        </SearchForm>
        <Link to="/products/new" className="btn btn-primary">
          {t('product.addNew')}
        </Link>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      {result && (
        <>
          <div className="table-scroll">
            <table className="table product-table">
              <colgroup>
                <col className="col-stt" />
                <col className="col-image" />
                <col />
                <col className="col-category" />
                <col className="col-brand" />
                <col className="col-price" />
                <col className="col-stock" />
                <col className="col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th className="stt">{t('common.index')}</th>
                  <th>{t('product.image')}</th>
                  <th>{t('common.name')}</th>
                  <th>{t('product.category')}</th>
                  <th>{t('product.brand')}</th>
                  <SortHeader column="PRICE" sort={sort} onSort={handleSort}>
                    {t('product.price')}
                  </SortHeader>
                  <SortHeader column="STOCK" sort={sort} onSort={handleSort}>
                    {t('product.stock')}
                  </SortHeader>
                  <th className="actions">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {result.content.map((p, index) => (
                  <tr key={p.id} className={p.deleted ? 'row-deleted' : undefined}>
                    <td className="stt">{rowNumber(result.page, index)}</td>
                    <td>
                      {p.thumbnailUrl ? (
                        <img src={imageUrl(p.thumbnailUrl)} alt="" className="thumb" />
                      ) : (
                        <span className="thumb thumb-empty" />
                      )}
                    </td>
                    <td>
                      <DetailTrigger detail={ProductDetailModal} id={p.id}>
                        {p.name}
                      </DetailTrigger>
                      {p.deleted && <span className="badge">{t('product.discontinued')}</span>}
                    </td>
                    <td>{p.categoryName}</td>
                    <td>{p.brandName || '—'}</td>
                    <td>{formatPriceRange(p.minPrice, p.maxPrice)}</td>
                    <td>
                      {t('product.stockCount', { count: p.variantCount, totalStock: p.totalStock })}
                    </td>
                    <td className="actions">
                      {!p.deleted && (
                        <>
                          <RowAction
                            icon="pencil"
                            label={t('common.edit')}
                            to={`/products/${p.id}`}
                          />
                          <RowAction
                            icon="trash"
                            label={t('common.delete')}
                            danger
                            onClick={() => handleDelete(p)}
                          />
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {result.content.length === 0 && (
                  <tr>
                    <td colSpan={8} className="muted">
                      {t('product.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export default ProductListPage;
