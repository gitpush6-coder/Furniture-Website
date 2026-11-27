import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, RotateCcw, ArrowUpDown } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/products/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';
import { CatalogStatusState } from '../components/common/CatalogStatusState';

export const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'all';
  const queryParam = searchParams.get('search') || '';

  const { products, categories, loading, error, refreshCatalog } = useCatalog();

  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [searchTerm, setSearchTerm] = useState(queryParam);
  const [sortBy, setSortBy] = useState('featured');
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    document.title = 'Shop Furniture Collection | AP Furniture';
  }, []);

  useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    setSearchTerm(queryParam);
  }, [queryParam]);

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return products
      .filter((item) => {
        const matchesCategory =
          selectedCategory === 'all' || item.category === selectedCategory;
        const matchesSearch =
          !term ||
          (item.name || '').toLowerCase().includes(term) ||
          (item.material || '').toLowerCase().includes(term) ||
          (item.categoryName || '').toLowerCase().includes(term) ||
          (item.sku || '').toLowerCase().includes(term);
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return Number(a.price || 0) - Number(b.price || 0);
        if (sortBy === 'price-high') return Number(b.price || 0) - Number(a.price || 0);
        if (sortBy === 'rating') return Number(b.rating || 0) - Number(a.rating || 0);
        if (sortBy === 'newest') return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
        return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      });
  }, [products, selectedCategory, searchTerm, sortBy]);

  const handleCategorySelect = (catId) => {
    setSelectedCategory(catId);
    if (catId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', catId);
    }
    setSearchParams(searchParams);
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSearchTerm('');
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-10 sm:py-14">
      <div className="container-custom">
        {/* Page Banner / Header */}
        <div className="border-b border-gray-200/60 pb-8 mb-8">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            The AP Master Catalog
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
            Signature Furniture Collection
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Thoughtfully engineered living, dining, bedroom, and office furniture crafted from solid hardwoods and natural textiles.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-8 bg-white p-4 sm:p-5 rounded-3xl border border-gray-200/70 shadow-soft">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by name, material, SKU..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-2xl text-xs sm:text-sm text-brandText placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-brandText-muted">
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort by:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2.5 px-3 bg-[#FAF9F6] border border-gray-200 rounded-2xl text-xs sm:text-sm font-medium text-brandText focus:outline-none focus:border-primary"
            >
              <option value="featured">Featured First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest Arrivals</option>
            </select>

            {(selectedCategory !== 'all' || searchTerm) && (
              <button
                onClick={handleResetFilters}
                className="p-2.5 text-brandText-muted hover:text-red-500 rounded-2xl hover:bg-red-50 transition-colors flex items-center gap-1.5 text-xs font-medium"
                title="Reset filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
          <button
            onClick={() => handleCategorySelect('all')}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-primary text-secondary-light shadow-soft'
                : 'bg-white text-brandText-muted hover:text-brandText border border-gray-200'
            }`}
          >
            All Pieces ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategorySelect(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-primary text-secondary-light shadow-soft'
                  : 'bg-white text-brandText-muted hover:text-brandText border border-gray-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {!loading && !error && (
          <div className="flex items-center justify-between text-xs text-brandText-muted mb-6">
            <span>
              Showing <strong>{filteredProducts.length}</strong> creations
            </span>
            {selectedCategory !== 'all' && (
              <span>
                Filtered by:{' '}
                <strong>{categories.find((c) => c.id === selectedCategory)?.name || selectedCategory}</strong>
              </span>
            )}
          </div>
        )}

        {loading || error ? (
          <CatalogStatusState
            loading={loading}
            error={error}
            onRetry={refreshCatalog}
            skeletonCount={8}
          />
        ) : products.length === 0 ? (
          <CatalogStatusState
            empty
            emptyTitle="Storefront Catalogue is Empty"
            emptyDescription="No published products exist in Cloud Firestore right now."
          />
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-200/60 shadow-soft max-w-lg mx-auto my-12">
            <SlidersHorizontal className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-serif text-xl font-bold text-brandText">
              No pieces match your criteria
            </h3>
            <p className="text-sm text-brandText-muted mt-2">
              Try adjusting your search terms or clearing selected category filters.
            </p>
            <button onClick={handleResetFilters} className="mt-6 btn-primary py-3 px-6 text-xs">
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        )}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </main>
  );
};
