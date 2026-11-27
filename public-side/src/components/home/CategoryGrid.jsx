import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { CategoryCard } from '../common/CategoryCard';
import { CatalogStatusState } from '../common/CatalogStatusState';

export const CategoryGrid = () => {
  const { categories, loading, error, refreshCatalog } = useCatalog();

  return (
    <section className="section-padding bg-[#FAF9F6]">
      <div className="container-custom">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Curated Spaces
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
              Shop by Category
            </h2>
            <p className="text-brandText-muted text-sm sm:text-base mt-2 max-w-xl">
              Architecturally engineered for modern living, crafted with natural materials designed to age with grace.
            </p>
          </div>

          <Link
            to="/categories"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-light transition-colors group"
          >
            <span>View All Categories</span>
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {loading || error || categories.length === 0 ? (
          <CatalogStatusState
            loading={loading}
            error={error}
            empty={!loading && !error && categories.length === 0}
            emptyTitle="No Visible Categories"
            emptyDescription="No visible furniture categories are currently published in Cloud Firestore."
            onRetry={refreshCatalog}
            skeletonCount={3}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
            {categories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
