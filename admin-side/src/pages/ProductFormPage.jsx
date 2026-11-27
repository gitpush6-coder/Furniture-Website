import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2 } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StorefrontImage } from '../components/common/StorefrontImage';
import { useToast } from '../context/ToastContext';
import {
  getProductById,
  createProduct,
  updateProduct,
} from '../services/productAdminService';
import { listCategoriesWithCounts } from '../services/categoryAdminService';

const EMPTY_FORM = {
  id: '',
  name: '',
  sku: '',
  category: '',
  categoryName: '',
  price: '',
  originalPrice: '',
  description: '',
  image: '/images/products/',
  secondaryImage: '',
  galleryImagesText: '',
  material: '',
  dimensions: '',
  color: '',
  badge: '',
  stockQuantity: '',
  inStock: true,
  visible: true,
  isFeatured: false,
  isNewArrival: false,
  isBestSeller: false,
  variants: [],
};

export const ProductFormPage = () => {
  const { productId } = useParams();
  const isEdit = Boolean(productId);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = isEdit
      ? `Edit ${productId} | AP Furniture Admin`
      : 'Add Product | AP Furniture Admin';
  }, [isEdit, productId]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const cats = await listCategoriesWithCounts().catch(() => []);
        if (!active) return;
        setCategories(cats);

        if (isEdit) {
          const prod = await getProductById(productId);
          if (!active) return;
          if (!prod) {
            setLoadError(`Product "${productId}" was not found in Firestore.`);
            return;
          }
          setForm({
            id: prod.id,
            name: prod.name || '',
            sku: prod.sku || '',
            category: prod.category || '',
            categoryName: prod.categoryName || '',
            price: String(prod.price ?? ''),
            originalPrice:
              typeof prod.originalPrice === 'number' ? String(prod.originalPrice) : '',
            description: prod.description || '',
            image: prod.image || '',
            secondaryImage: prod.secondaryImage || '',
            galleryImagesText: Array.isArray(prod.galleryImages)
              ? prod.galleryImages.join('\n')
              : '',
            material: prod.material || '',
            dimensions: prod.dimensions || '',
            color: prod.color || '',
            badge: prod.badge || '',
            stockQuantity:
              Number.isInteger(prod.stockQuantity) ? String(prod.stockQuantity) : '',
            inStock: prod.inStock !== false,
            visible: prod.visible !== false,
            isFeatured: Boolean(prod.isFeatured),
            isNewArrival: Boolean(prod.isNewArrival),
            isBestSeller: Boolean(prod.isBestSeller),
            variants: Array.isArray(prod.variants) ? prod.variants : [],
            colors: Array.isArray(prod.colors) ? prod.colors : [],
            materials: Array.isArray(prod.materials) ? prod.materials : [],
            rating: prod.rating ?? 0,
            reviewsCount: prod.reviewsCount ?? 0,
          });
        } else if (cats.length > 0) {
          setForm((prev) => ({
            ...prev,
            category: cats[0].id,
            categoryName: cats[0].name,
          }));
        }
      } catch (err) {
        if (active) setLoadError(err?.message || 'Unable to load product editor.');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [isEdit, productId]);

  const handleCategoryChange = (catId) => {
    const match = categories.find((c) => c.id === catId);
    setForm((prev) => ({
      ...prev,
      category: catId,
      categoryName: match ? match.name : catId,
    }));
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...(prev.variants || []),
        {
          color: '',
          material: '',
          price: prev.price || '',
          originalPrice: prev.originalPrice || '',
          image: prev.image || '',
          inStock: true,
        },
      ],
    }));
  };

  const updateVariantField = (idx, field, val) => {
    setForm((prev) => {
      const next = [...(prev.variants || [])];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, variants: next };
    });
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      variants: (prev.variants || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const galleryImages = form.galleryImagesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      const existingColorMap = new Map(
        (form.colors || []).map((c) => [String(c.name || '').trim().toLowerCase(), c])
      );
      const distinctColors = [];
      const distinctMaterials = [];
      (form.variants || []).forEach((v) => {
        const colName = String(v.color || '').trim();
        const matName = String(v.material || '').trim();
        if (colName && !distinctColors.some((c) => c.name.toLowerCase() === colName.toLowerCase())) {
          const prevColor = existingColorMap.get(colName.toLowerCase());
          distinctColors.push({
            id: prevColor?.id || colName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: colName,
            value: prevColor?.value || '#244B3C',
            ...(v.image ? { image: v.image } : prevColor?.image ? { image: prevColor.image } : {}),
          });
        }
        if (matName && !distinctMaterials.some((m) => m.name.toLowerCase() === matName.toLowerCase())) {
          distinctMaterials.push({
            id: matName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: matName,
          });
        }
      });

      const hasVariantRows = (form.variants || []).some(
        (v) => String(v.color || '').trim() || String(v.material || '').trim()
      );

      const payload = {
        ...form,
        galleryImages,
        colors: hasVariantRows ? distinctColors : (form.colors || []),
        materials: hasVariantRows ? distinctMaterials : (form.materials || []),
      };

      if (isEdit) {
        await updateProduct(productId, payload);
        addToast({
          title: 'Product Updated',
          message: `"${form.name}" saved to Firestore.`,
          type: 'success',
        });
      } else {
        await createProduct(payload);
        addToast({
          title: 'Product Created',
          message: `"${form.name}" added to Firestore.`,
          type: 'success',
        });
      }
      navigate('/products');
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err?.message || 'Could not save product.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title={isEdit ? `Edit Product: ${productId}` : 'Add New Product'}>
      <div className="space-y-4 sm:space-y-5 max-w-5xl">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244B3C] hover:text-[#B99A62]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading product form..." />
        ) : loadError ? (
          <ErrorBanner status="error" title="Cannot load product" message={loadError} />
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Product ID {isEdit ? '(Locked)' : '*'}
                </label>
                <input
                  type="text"
                  value={form.id}
                  disabled={isEdit}
                  onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))}
                  placeholder="e.g. ap-134"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm font-mono disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  SKU (Optional)
                </label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                  placeholder="e.g. AP-SOFA-134"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Category *
                </label>
                {categories.length > 0 ? (
                  <select
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    placeholder="e.g. living-room"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Badge Label
                </label>
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                  placeholder="Best Seller, New, Popular..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Selling Price (INR ₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Original Price (INR ₹)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.originalPrice}
                  onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Materials Summary
                </label>
                <input
                  type="text"
                  value={form.material}
                  onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Dimensions
                </label>
                <input
                  type="text"
                  value={form.dimensions}
                  onChange={(e) => setForm((p) => ({ ...p, dimensions: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Primary Color Description
                </label>
                <input
                  type="text"
                  value={form.color}
                  onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Stock Quantity (Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stockQuantity}
                  onChange={(e) => setForm((p) => ({ ...p, stockQuantity: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Primary Image Path/URL *
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="/images/products/..."
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Secondary Image Path/URL
                </label>
                <input
                  type="text"
                  value={form.secondaryImage}
                  onChange={(e) => setForm((p) => ({ ...p, secondaryImage: e.target.value }))}
                  placeholder="/images/products/..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Additional Gallery Images (one per line)
                </label>
                <textarea
                  rows={2}
                  value={form.galleryImagesText}
                  onChange={(e) => setForm((p) => ({ ...p, galleryImagesText: e.target.value }))}
                  placeholder="/images/products/extra-1.jpg"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs font-mono"
                />
              </div>

              {(form.image || form.secondaryImage) && (
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {form.image && (
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                      <StorefrontImage
                        src={form.image}
                        alt={form.name || 'Primary preview'}
                        loading="eager"
                        wrapperClassName="w-14 h-14 rounded-xl bg-[#EAE4D8] border border-gray-200 flex-shrink-0"
                        className="w-full h-full object-cover"
                      />
                      <div className="text-xs text-[#626262] min-w-0">
                        <span className="font-semibold text-[#244B3C] block">Primary Image Preview</span>
                        <span className="font-mono text-[11px] truncate block">{form.image}</span>
                      </div>
                    </div>
                  )}
                  {form.secondaryImage && (
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                      <StorefrontImage
                        src={form.secondaryImage}
                        alt={form.name ? `${form.name} secondary` : 'Secondary preview'}
                        loading="eager"
                        wrapperClassName="w-14 h-14 rounded-xl bg-[#EAE4D8] border border-gray-200 flex-shrink-0"
                        className="w-full h-full object-cover"
                      />
                      <div className="text-xs text-[#626262] min-w-0">
                        <span className="font-semibold text-[#244B3C] block">Secondary Image Preview</span>
                        <span className="font-mono text-[11px] truncate block">{form.secondaryImage}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-5 pt-2 border-t border-gray-100 text-xs font-medium text-[#244B3C]">
              {[
                { key: 'inStock', label: 'In Stock' },
                { key: 'visible', label: 'Visible in Storefront' },
                { key: 'isFeatured', label: 'Featured' },
                { key: 'isNewArrival', label: 'New Arrival' },
                { key: 'isBestSeller', label: 'Best Seller' },
              ].map((flag) => (
                <label key={flag.key} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form[flag.key])}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, [flag.key]: e.target.checked }))
                    }
                    className="rounded border-gray-300 text-[#244B3C]"
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            {/* Variants Editor */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                  Variant Combinations ({form.variants?.length || 0})
                </h3>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="px-3 py-1.5 rounded-xl bg-[#FAF9F6] border border-gray-200 text-xs font-semibold text-[#244B3C] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Variant</span>
                </button>
              </div>

              {(form.variants || []).map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-2xl bg-[#FAF9F6] border border-gray-200/70 items-center"
                >
                  <input
                    type="text"
                    value={v.color || ''}
                    onChange={(e) => updateVariantField(idx, 'color', e.target.value)}
                    placeholder="Color"
                    aria-label={`Variant ${idx + 1} color`}
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={v.material || ''}
                    onChange={(e) => updateVariantField(idx, 'material', e.target.value)}
                    placeholder="Material"
                    aria-label={`Variant ${idx + 1} material`}
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    value={v.price ?? ''}
                    onChange={(e) => updateVariantField(idx, 'price', e.target.value)}
                    placeholder="Price ₹"
                    aria-label={`Variant ${idx + 1} price`}
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    value={v.originalPrice ?? ''}
                    onChange={(e) => updateVariantField(idx, 'originalPrice', e.target.value)}
                    placeholder="MRP ₹"
                    aria-label={`Variant ${idx + 1} original price`}
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={v.image || ''}
                    onChange={(e) => updateVariantField(idx, 'image', e.target.value)}
                    placeholder="/images/..."
                    aria-label={`Variant ${idx + 1} image`}
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono"
                  />
                  <label className="sm:col-span-1 inline-flex items-center justify-center gap-1 text-[11px] font-medium text-[#244B3C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={v.inStock !== false}
                      onChange={(e) => updateVariantField(idx, 'inStock', e.target.checked)}
                    />
                    <span>Stock</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeVariantRow(idx)}
                    className="sm:col-span-1 p-2 rounded-xl text-red-700 hover:bg-red-50 flex justify-center"
                    aria-label={`Remove variant ${idx + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Link
                to="/products"
                className="px-5 py-2.5 rounded-2xl border border-gray-200 text-xs font-semibold text-[#252525] hover:bg-gray-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-2xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
};
