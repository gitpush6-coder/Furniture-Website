import React, { useEffect } from 'react';
import { Compass } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { CategoryCard } from '../components/common/CategoryCard';
import { CatalogStatusState } from '../components/common/CatalogStatusState';

export const CategoriesPage = () => {
  const { categories, loading, error, refreshCatalog } = useCatalog();

  useEffect(() => {
    document.title = 'Furniture Categories & Room Curations | AP Furniture';
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-12 sm:py-16">
      <div className="container-custom">
        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-secondary border border-accent/30 text-xs font-semibold text-primary mb-3">
            <Compass className="w-3.5 h-3.5 text-accent" />
            <span>ARCHITECTURAL ROOM DIRECTORY</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-primary">
            Curated Spaces & Categories
          </h1>
          <p className="text-brandText-muted text-base mt-3 leading-relaxed">
            Every room tells a story of balance, warmth, and proportion. Explore our complete furniture portfolios engineered for modern living.
          </p>
        </div>

        {loading || error || categories.length === 0 ? (
          <CatalogStatusState
            loading={loading}
            error={error}
            empty={!loading && !error && categories.length === 0}
            emptyTitle="No Categories Published"
            emptyDescription="No visible categories exist in Cloud Firestore right now."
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
    </main>
  );
};
