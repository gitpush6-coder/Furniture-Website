import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ProductCard } from '../products/ProductCard';
import { QuickViewModal } from '../common/QuickViewModal';
import { CatalogStatusState } from '../common/CatalogStatusState';

export const FeaturedProducts = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const { products, categories, loading, error, refreshCatalog } = useCatalog();

  const tabs = [
    { id: 'all', label: 'All Featured' },
    ...categories.slice(0, 5).map((c) => ({
      id: c.id,
      label: c.name.split(' ')[0] || c.name,
    })),
  ];

  const featured = products.filter((item) => item.isFeatured);
  const displayProducts =
    activeTab === 'all'
      ? featured.slice(0, 8)
      : featured.filter((item) => item.category === activeTab);

  return (
    <section className="section-padding bg-[#FAF9F6] border-t border-gray-200/40">
      <div className="container-custom">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Masterpiece Gallery
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
              Featured Creations
            </h2>
            <p className="text-brandText-muted text-sm sm:text-base mt-2 max-w-xl">
              Signature expressions crafted with natural timbers, tactile linens, and hand-finished details.
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-primary text-secondary-light shadow-soft'
                    : 'bg-white text-brandText-muted hover:text-brandText border border-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading || error || displayProducts.length === 0 ? (
          <CatalogStatusState
            loading={loading}
            error={error}
            empty={!loading && !error && displayProducts.length === 0}
            emptyTitle="No Featured Pieces Found"
            emptyDescription="No published featured furniture pieces match this tab right now."
            onRetry={refreshCatalog}
            skeletonCount={4}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {displayProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        )}

        {/* View All CTA */}
        <div className="text-center mt-12 sm:mt-16">
          <Link
            to="/shop"
            className="btn-outline px-8 py-3.5 inline-flex items-center gap-2 group"
          >
            <span>Explore All {products.length > 0 ? `${products.length} ` : ''}Designs</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  );
};
