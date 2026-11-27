import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ProductCard } from '../products/ProductCard';
import { QuickViewModal } from '../common/QuickViewModal';
import { CatalogStatusState } from '../common/CatalogStatusState';

export const NewArrivals = () => {
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const { products, loading, error, refreshCatalog } = useCatalog();
  const newArrivals = products.filter((item) => item.isNewArrival).slice(0, 4);

  return (
    <section className="section-padding bg-[#FAF9F6] border-t border-gray-200/40">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>Season Premiere</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
              New Seasonal Arrivals
            </h2>
            <p className="text-brandText-muted text-sm sm:text-base mt-2 max-w-xl">
              Fresh silhouettes featuring honed Italian travertine, fluted oak tambour, and cantilevered cane joinery.
            </p>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-light transition-colors group"
          >
            <span>Explore All New Arrivals</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {loading || error || newArrivals.length === 0 ? (
          <CatalogStatusState
            loading={loading}
            error={error}
            empty={!loading && !error && newArrivals.length === 0}
            emptyTitle="No New Arrivals Listed"
            emptyDescription="New seasonal arrivals will appear here automatically once published."
            onRetry={refreshCatalog}
            skeletonCount={4}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {newArrivals.map((product) => (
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
    </section>
  );
};
