import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCatalog } from '../context/CatalogContext';
import { ProductCard } from '../components/products/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';

export const WishlistPage = () => {
  const { wishlistItems, wishlistCount } = useWishlist();
  const { getProductById } = useCatalog();
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const syncedWishlistItems = wishlistItems.map(
    (item) => getProductById(item.id) || item
  );

  useEffect(() => {
    document.title = `My Wishlist (${wishlistCount}) | AP Furniture`;
  }, [wishlistCount]);

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-12 sm:py-16">
      <div className="container-custom">
        {/* Header */}
        <div className="border-b border-gray-200/60 pb-8 mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
            <Heart className="w-4 h-4 text-red-500 fill-current" />
            <span>Saved Creations</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
            Your Wishlist ({wishlistCount})
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-2">
            Keep track of your favorite timeless pieces and move them to your bag when you are ready.
          </p>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-16 px-4 bg-white rounded-3xl border border-gray-200/70 shadow-soft">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center text-red-400 mx-auto mb-4">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-brandText">
              Your wishlist is empty
            </h3>
            <p className="text-sm text-brandText-muted mt-2">
              Browse our handcrafted furniture and tap the heart icon on any piece to save it here.
            </p>
            <Link to="/shop" className="btn-primary mt-6 inline-flex items-center gap-2">
              <span>Explore Collection</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {syncedWishlistItems.map((product) => (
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
