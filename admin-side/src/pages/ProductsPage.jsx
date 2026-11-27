import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Armchair,
  Plus,
  Search,
  Pencil,
  Archive,
  Eye,
  Trash2,
  RefreshCw,
  IndianRupee,
  X,
  Save,
} from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { StorefrontImage } from '../components/common/StorefrontImage';
import { useDebounce } from '../hooks/useDebounce';
import { usePagination } from '../hooks/usePagination';
import { useToast } from '../context/ToastContext';
import {
  listProducts,
  setProductVisibility,
  deleteProductSafely,
  checkProductOrderReferences,
  quickUpdateProductPricingStock,
} from '../services/productAdminService';
import { listCategoriesWithCounts } from '../services/categoryAdminService';
import { formatPrice, toTimestampMs } from '../utils/formatters';

export const ProductsPage = () => {
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialAvailability = searchParams.get('availability');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 200);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState(
    ['in-stock', 'out-of-stock', 'archived'].includes(initialAvailability)
      ? initialAvailability
      : 'all'
  );
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    if (['in-stock', 'out-of-stock', 'archived'].includes(initialAvailability)) {
      setAvailabilityFilter(initialAvailability);
    }
  }, [initialAvailability]);

  const [actionDialog, setActionDialog] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const [quickEdit, setQuickEdit] = useState(null);
  const [savingQuickEdit, setSavingQuickEdit] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    try {
      const [prods, cats] = await Promise.all([
        listProducts(),
        listCategoriesWithCounts().catch(() => []),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Products | AP Furniture Admin';
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchesSearch =
          !q ||
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q) ||
          String(p.id || '').toLowerCase().includes(q);
        const matchesCategory =
          categoryFilter === 'all' || p.category === categoryFilter;
        const matchesAvailability =
          availabilityFilter === 'all' ||
          (availabilityFilter === 'in-stock' && p.inStock !== false && p.visible !== false) ||
          (availabilityFilter === 'out-of-stock' && p.inStock === false) ||
          (availabilityFilter === 'archived' && p.visible === false);
        return matchesSearch && matchesCategory && matchesAvailability;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return Number(a.price || 0) - Number(b.price || 0);
        if (sortBy === 'price-desc') return Number(b.price || 0) - Number(a.price || 0);
        if (sortBy === 'name-asc') return String(a.name || '').localeCompare(String(b.name || ''));
        return toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt) || a.id.localeCompare(b.id);
      });
  }, [products, debouncedSearch, categoryFilter, availabilityFilter, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filteredProducts, 10);

  useEffect(() => {
    resetPage();
  }, [debouncedSearch, categoryFilter, availabilityFilter, sortBy]);

  const openDeleteOrArchive = async (product) => {
    const refCheck = await checkProductOrderReferences(product.id);
    if (refCheck.referenced) {
      setActionDialog({
        mode: 'archive',
        product,
        title: `Archive "${product.name}"?`,
        message: refCheck.verified
          ? 'This product appears in historical customer order items, so permanent deletion is blocked to preserve order history. Archiving hides it from the storefront safely.'
          : `Could not confirm zero historical order references (${refCheck.reason}). Archiving hides this product safely without affecting past orders.`,
      });
    } else {
      setActionDialog({
        mode: 'delete',
        product,
        title: `Delete "${product.name}"?`,
        message:
          'No customer order items reference this product. Permanently remove this Firestore product document, or cancel and archive instead?',
      });
    }
  };

  const handleConfirmDialog = async () => {
    if (!actionDialog) return;
    setBusyAction(true);
    try {
      if (actionDialog.mode === 'archive') {
        await setProductVisibility(actionDialog.product.id, false);
        addToast({
          title: 'Product Archived',
          message: `"${actionDialog.product.name}" hidden from storefront.`,
          type: 'success',
        });
      } else if (actionDialog.mode === 'restore') {
        await setProductVisibility(actionDialog.product.id, true);
        addToast({
          title: 'Product Restored',
          message: `"${actionDialog.product.name}" is visible again.`,
          type: 'success',
        });
      } else if (actionDialog.mode === 'delete') {
        await deleteProductSafely(actionDialog.product.id);
        addToast({
          title: 'Product Deleted',
          message: `"${actionDialog.product.name}" deleted from Firestore.`,
          type: 'success',
        });
      }
      setActionDialog(null);
      await loadData();
    } catch (err) {
      addToast({
        title: 'Action Failed',
        message: err?.message || 'Unable to update product.',
        type: 'error',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleQuickEditSave = async (e) => {
    e.preventDefault();
    if (!quickEdit) return;
    setSavingQuickEdit(true);
    try {
      await quickUpdateProductPricingStock(quickEdit.id, {
        price: quickEdit.price,
        originalPrice: quickEdit.originalPrice,
        stockQuantity: quickEdit.stockQuantity,
        inStock: quickEdit.inStock,
      });
      addToast({
        title: 'Price & Stock Updated',
        message: `"${quickEdit.name}" updated in Firestore.`,
        type: 'success',
      });
      setQuickEdit(null);
      await loadData();
    } catch (err) {
      addToast({
        title: 'Quick Update Failed',
        message: err?.message || 'Unable to update price and stock.',
        type: 'error',
      });
    } finally {
      setSavingQuickEdit(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setCategoryFilter('all');
    setAvailabilityFilter('all');
    setSortBy('newest');
  };

  return (
    <AdminLayout title="Products Management">
      <div className="space-y-4 sm:space-y-5">
        {/* Compact Header Bar */}
        <div className="bg-white rounded-2xl px-5 py-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C]">
              Furniture Catalog ({products.length})
            </h2>
            <p className="text-xs text-[#626262] mt-0.5">
              Manage Firestore products, variants, pricing, stock availability, and visibility.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/70 border border-gray-200 text-xs font-semibold text-[#244B3C] inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/products/new"
              className="px-3.5 py-2 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-soft"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200/80 shadow-soft grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name, SKU, or ID..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="md:col-span-3 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
            className="md:col-span-2 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
          >
            <option value="all">All Status</option>
            <option value="in-stock">In Stock &amp; Visible</option>
            <option value="out-of-stock">Out of Stock</option>
            <option value="archived">Archived / Hidden</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="md:col-span-2 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
          >
            <option value="newest">Creation Date</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name (A-Z)</option>
          </select>
        </div>

        {/* Table / Empty / Error */}
        {loading ? (
          <LoadingState message="Loading Firestore products..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load products"
            message={errorObj.message}
            onRetry={loadData}
          />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Armchair}
            title="No Products Found"
            description="Add your first furniture product to Firestore to display it in the catalog."
            action={
              <Link
                to="/products/new"
                className="px-4 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </Link>
            }
          />
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={Armchair}
            title="No Matching Products"
            description="Adjust your search query or filters to view matching furniture pieces."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-soft space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-[#626262]">
                    <th className="py-3 pr-4 font-bold">Product</th>
                    <th className="py-3 pr-4 font-bold">Category</th>
                    <th className="py-3 pr-4 font-bold">Price</th>
                    <th className="py-3 pr-4 font-bold">Availability</th>
                    <th className="py-3 pr-4 font-bold">Visibility</th>
                    <th className="py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedItems.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6]/70">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <StorefrontImage
                            src={p.image}
                            alt={p.name}
                            wrapperClassName="w-11 h-11 rounded-xl bg-[#EAE4D8] flex-shrink-0 border border-gray-200/60"
                            className="w-full h-full object-cover"
                          />
                          <div>
                            <Link
                              to={`/products/${encodeURIComponent(p.id)}/edit`}
                              className="font-semibold text-[#244B3C] hover:text-[#B99A62] block"
                            >
                              {p.name}
                            </Link>
                            <span className="text-[11px] font-mono text-[#626262]">
                              ID: {p.id} {p.sku ? `· SKU: ${p.sku}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-[#252525]">
                        {p.categoryName || p.category}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[#244B3C]">
                        <div>{formatPrice(p.price)}</div>
                        {p.originalPrice > p.price && (
                          <span className="text-[11px] line-through text-[#8E8E8E]">
                            {formatPrice(p.originalPrice)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="space-y-1">
                          <StatusBadge
                            status={p.inStock === false ? 'Out of Stock' : 'In Stock'}
                          />
                          {Number.isInteger(p.stockQuantity) && (
                            <span className="block text-[11px] font-mono text-[#626262]">
                              Qty: {p.stockQuantity}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge
                          status={p.visible === false ? 'Archived' : 'Visible'}
                        />
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setQuickEdit({
                                id: p.id,
                                name: p.name,
                                price: String(p.price ?? ''),
                                originalPrice:
                                  typeof p.originalPrice === 'number' ? String(p.originalPrice) : '',
                                stockQuantity:
                                  Number.isInteger(p.stockQuantity) ? String(p.stockQuantity) : '',
                                inStock: p.inStock !== false,
                              })
                            }
                            className="p-2 rounded-xl border border-gray-200 text-[#244B3C] hover:bg-[#FAF9F6]"
                            title="Quick update price & stock"
                            aria-label={`Quick update price and stock for ${p.name}`}
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            to={`/products/${encodeURIComponent(p.id)}/edit`}
                            className="p-2 rounded-xl border border-gray-200 text-[#244B3C] hover:bg-[#FAF9F6]"
                            title="Edit full product"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Link>
                          {p.visible === false ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActionDialog({
                                  mode: 'restore',
                                  product: p,
                                  title: `Restore "${p.name}"?`,
                                  message:
                                    'Make this product visible on the AP Furniture catalog again.',
                                })
                              }
                              className="p-2 rounded-xl border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              title="Restore visibility"
                              aria-label={`Restore ${p.name}`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setActionDialog({
                                  mode: 'archive',
                                  product: p,
                                  title: `Archive "${p.name}"?`,
                                  message:
                                    'Hides this product from the public storefront while preserving order history and catalog data. You can restore visibility anytime.',
                                })
                              }
                              className="p-2 rounded-xl border border-gray-200 text-amber-800 hover:bg-amber-50"
                              title="Archive / Hide product"
                              aria-label={`Archive ${p.name}`}
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openDeleteOrArchive(p)}
                            className="p-2 rounded-xl border border-gray-200 text-red-700 hover:bg-red-50"
                            title="Delete product"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </section>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(actionDialog)}
        title={actionDialog?.title}
        message={actionDialog?.message}
        confirmLabel={
          actionDialog?.mode === 'delete'
            ? 'Delete Permanently'
            : actionDialog?.mode === 'restore'
              ? 'Restore Visibility'
              : 'Archive Product'
        }
        tone={actionDialog?.mode === 'delete' ? 'danger' : 'primary'}
        busy={busyAction}
        onConfirm={handleConfirmDialog}
        onCancel={() => setActionDialog(null)}
      />

      {quickEdit && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleQuickEditSave}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-elevated border border-gray-200 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                  Quick Price &amp; Stock Update
                </h3>
                <p className="text-xs text-[#626262] truncate max-w-[280px]">{quickEdit.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setQuickEdit(null)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700"
                aria-label="Close quick edit"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={quickEdit.price}
                  onChange={(e) => setQuickEdit((q) => ({ ...q, price: e.target.value }))}
                  required
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Original Price (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  value={quickEdit.originalPrice}
                  onChange={(e) =>
                    setQuickEdit((q) => ({ ...q, originalPrice: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Stock Quantity (Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={quickEdit.stockQuantity}
                  onChange={(e) =>
                    setQuickEdit((q) => ({ ...q, stockQuantity: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#244B3C] cursor-pointer">
              <input
                type="checkbox"
                checked={quickEdit.inStock}
                onChange={(e) => setQuickEdit((q) => ({ ...q, inStock: e.target.checked }))}
              />
              <span>In Stock</span>
            </label>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setQuickEdit(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingQuickEdit}
                className="px-5 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingQuickEdit ? 'Saving...' : 'Save Update'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
