import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Layers, Plus, Pencil, Trash2, Search, X, Save, RefreshCw, Eye, Archive } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { StorefrontImage } from '../components/common/StorefrontImage';
import { useToast } from '../context/ToastContext';
import {
  listCategoriesWithCounts,
  createCategory,
  updateCategory,
  setCategoryVisibility,
  deleteCategorySafely,
} from '../services/categoryAdminService';
import { slugifyId } from '../utils/formatters';

const EMPTY_CATEGORY = {
  id: '',
  name: '',
  tagline: '',
  description: '',
  image: '/images/categories/',
  featured: true,
  visible: true,
};

export const CategoriesPage = () => {
  const { addToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name-asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CATEGORY);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    try {
      const list = await listCategoriesWithCounts();
      setCategories(list);
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Categories | AP Furniture Admin';
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return categories
      .filter((c) => {
        const matchesSearch =
          !q ||
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.id || '').toLowerCase().includes(q);
        const matchesVisibility =
          visibilityFilter === 'all' ||
          (visibilityFilter === 'visible' && c.visible !== false) ||
          (visibilityFilter === 'hidden' && c.visible === false);
        return matchesSearch && matchesVisibility;
      })
      .sort((a, b) => {
        if (sortBy === 'count-desc') return (b.productCount || 0) - (a.productCount || 0);
        if (sortBy === 'name-desc') return String(b.name || '').localeCompare(String(a.name || ''));
        return String(a.name || '').localeCompare(String(b.name || ''));
      });
  }, [categories, searchTerm, visibilityFilter, sortBy]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_CATEGORY);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      id: cat.id,
      name: cat.name || '',
      tagline: cat.tagline || '',
      description: cat.description || '',
      image: cat.image || '',
      featured: Boolean(cat.featured),
      visible: cat.visible !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateCategory(editingId, form);
        addToast({ title: 'Category Updated', message: `"${form.name}" saved.`, type: 'success' });
      } else {
        await createCategory(form);
        addToast({ title: 'Category Created', message: `"${form.name}" added.`, type: 'success' });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err?.message || 'Unable to save category.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategorySafely(deleteTarget.id);
      addToast({ title: 'Category Deleted', message: `"${deleteTarget.name}" removed.`, type: 'success' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      addToast({ title: 'Cannot Delete Category', message: err?.message, type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleVisibility = async (cat) => {
    const nextVisible = cat.visible === false;
    setTogglingId(cat.id);
    try {
      await setCategoryVisibility(cat.id, nextVisible);
      addToast({
        title: nextVisible ? 'Category Restored' : 'Category Archived',
        message: `"${cat.name}" is now ${nextVisible ? 'visible' : 'hidden'} on the storefront.`,
        type: 'success',
      });
      await loadData();
    } catch (err) {
      addToast({
        title: 'Visibility Update Failed',
        message: err?.message || 'Unable to update category visibility.',
        type: 'error',
      });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <AdminLayout title="Categories Management">
      <div className="space-y-4 sm:space-y-5">
        <div className="bg-white rounded-2xl px-5 py-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C]">
              Furniture Categories ({categories.length})
            </h2>
            <p className="text-xs text-[#626262] mt-0.5">
              Organize storefront categories, visibility, images, and live product relationships.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-gray-200 text-xs font-semibold text-[#244B3C] inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="px-3.5 py-2 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-soft"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search category name or slug..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
            />
          </div>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value)}
            aria-label="Filter category visibility"
            className="px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
          >
            <option value="all">All Visibility</option>
            <option value="visible">Visible</option>
            <option value="hidden">Archived / Hidden</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort categories"
            className="px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
          >
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="count-desc">Most Products</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading Firestore categories..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load categories"
            message={errorObj.message}
            onRetry={loadData}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No Categories Found"
            description="No categories matched or none have been migrated to Firestore yet."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-3xl overflow-hidden border border-gray-200/80 shadow-soft flex flex-col justify-between"
              >
                <div>
                  <div className="h-40 bg-[#EAE4D8] relative overflow-hidden">
                    <StorefrontImage
                      src={cat.image}
                      alt={cat.name}
                      wrapperClassName="w-full h-full"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3 flex gap-1.5 z-10">
                      {cat.featured && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/90 text-[#244B3C] border border-gray-200">
                          Featured
                        </span>
                      )}
                      <StatusBadge status={cat.visible === false ? 'Hidden' : 'Visible'} />
                    </div>
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                          {cat.name}
                        </h3>
                        <span className="font-mono text-[11px] text-[#626262]">
                          {cat.id}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-gray-200 text-xs font-bold text-[#244B3C]">
                        {cat.productCount} products
                      </span>
                    </div>
                    {cat.tagline && (
                      <p className="text-xs font-semibold text-[#9E814E]">{cat.tagline}</p>
                    )}
                    <p className="text-xs text-[#626262] line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-end gap-2 bg-[#FAF9F6]/50">
                  <button
                    type="button"
                    disabled={togglingId === cat.id}
                    onClick={() => handleToggleVisibility(cat)}
                    className={`px-3 py-1.5 rounded-xl border bg-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 ${
                      cat.visible === false
                        ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        : 'border-gray-200 text-amber-800 hover:bg-amber-50'
                    }`}
                  >
                    {cat.visible === false ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>Archive</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-[#244B3C] hover:bg-[#FAF9F6] inline-flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Category Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-elevated border border-gray-200 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-serif text-xl font-bold text-[#244B3C]">
                {editingId ? `Edit Category: ${editingId}` : 'Add Category'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Category Slug ID *
                </label>
                <input
                  type="text"
                  value={form.id}
                  disabled={Boolean(editingId)}
                  onChange={(e) => setForm((p) => ({ ...p, id: slugifyId(e.target.value) }))}
                  placeholder="e.g. outdoor-patio"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs font-mono disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((p) => ({
                      ...p,
                      name,
                      id: editingId ? p.id : p.id || slugifyId(name),
                    }));
                  }}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                  Image Path/URL *
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs font-mono"
                />
                {form.image && (
                  <div className="mt-2 flex items-center gap-3 p-2.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                    <StorefrontImage
                      src={form.image}
                      alt={form.name || 'Category preview'}
                      loading="eager"
                      wrapperClassName="w-12 h-12 rounded-xl bg-[#EAE4D8] border border-gray-200 flex-shrink-0"
                      className="w-full h-full object-cover"
                    />
                    <span className="font-mono text-[11px] text-[#626262] truncate block">
                      {form.image}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-5 pt-1 text-xs font-medium text-[#244B3C]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.visible}
                    onChange={(e) => setForm((p) => ({ ...p, visible: e.target.checked }))}
                  />
                  <span>Visible on Storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  <span>Featured</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Category'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        message="Deletion is allowed only if zero products belong to this category."
        confirmLabel="Delete Category"
        tone="danger"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
};
