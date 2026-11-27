import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Eye, Star, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice, calculateDiscount } from '../../utils/formatters';
import { Badge } from '../common/Badge';

export const ProductCard = ({ product, onQuickView }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [imageError, setImageError] = useState(false);

  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToast } = useToast();

  const isLiked = isInWishlist(product.id);
  const discountPercent = calculateDiscount(product.originalPrice, product.price);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsAdding(true);
    addToCart(product, 1);
    addToast({
      title: 'Added to Shopping Bag',
      message: `${product.name} has been added.`,
      type: 'cart',
    });
    setTimeout(() => setIsAdding(false), 800);
  };

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product);
    addToast({
      title: added ? 'Saved to Wishlist' : 'Removed from Wishlist',
      message: `${product.name} ${added ? 'added to your favorites' : 'removed'}.`,
      type: 'wishlist',
    });
  };

  // Safe local fallback image for furniture
  const displayImage = imageError
    ? '/images/products/ap-101-sofa-primary.jpg'
    : isHovered && product.secondaryImage
    ? product.secondaryImage
    : product.image;

  return (
    <article
      className="group relative bg-white rounded-3xl overflow-hidden border border-gray-100/80 shadow-soft hover:shadow-card transition-all duration-500 flex flex-col"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container with Badges & Floating Actions */}
      <div className="relative aspect-square bg-[#F7F5F0] overflow-hidden">
        <Link
          to={`/product/${product.id}`}
          className="block w-full h-full cursor-pointer"
          aria-label={`View details of ${product.name}`}
        >
          <img
            src={displayImage}
            alt={`${product.name} - ${product.categoryName || 'AP Furniture'} (${product.material || 'Solid Hardwood'})`}
            loading="lazy"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5 z-10 pointer-events-none">
          {product.badge && (
            <Badge variant="primary" className="bg-white/90 backdrop-blur-md text-primary shadow-xs">
              {product.badge}
            </Badge>
          )}
          {discountPercent > 0 && (
            <Badge variant="discount" className="bg-red-500/90 text-white border-transparent backdrop-blur-md">
              {discountPercent}% OFF
            </Badge>
          )}
        </div>

        {/* Wishlist Button (Always Accessible) */}
        <button
          onClick={handleWishlistToggle}
          className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 z-10 shadow-sm ${
            isLiked
              ? 'bg-red-50 text-red-500 shadow-md scale-105'
              : 'bg-white/90 text-brandText hover:text-red-500 hover:bg-white'
          }`}
          aria-label={isLiked ? `Remove ${product.name} from Wishlist` : `Add ${product.name} to Wishlist`}
        >
          <Heart className={`w-4 h-4 transition-transform ${isLiked ? 'fill-current scale-110' : ''}`} />
        </button>

        {/* Quick View Trigger (Desktop Hover Overlay) */}
        {onQuickView && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onQuickView(product);
            }}
            className="absolute bottom-3.5 left-1/2 -translate-x-1/2 px-4 py-2 bg-white/90 backdrop-blur-md text-brandText hover:text-primary rounded-full text-xs font-semibold shadow-soft opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 hidden sm:flex items-center gap-1.5"
            aria-label={`Quick view ${product.name}`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Quick View</span>
          </button>
        )}
      </div>

      {/* Product Content Details */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Materials */}
          <div className="flex items-center justify-between text-[11px] text-brandText-muted uppercase tracking-wider mb-1 font-semibold">
            <span>{product.categoryName || 'AP Collection'}</span>
            <span className="text-emerald-700 font-medium">In Stock</span>
          </div>

          {/* Product Name */}
          <Link
            to={`/product/${product.id}`}
            className="block group-hover:text-primary transition-colors"
          >
            <h3 className="font-serif text-base sm:text-lg font-bold text-brandText group-hover:text-primary transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          {/* Materials description snippet */}
          <p className="text-xs text-brandText-muted mt-1 line-clamp-1">
            {product.material || product.description}
          </p>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mt-2.5">
            <div className="flex text-amber-500">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 ${
                    star <= Math.round(product.rating || 5)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-bold text-brandText">
              {(product.rating || 5).toFixed(1)}
            </span>
            <span className="text-xs text-brandText-muted">
              ({product.reviewsCount || 40})
            </span>
          </div>
        </div>

        {/* Pricing & Add To Cart Button */}
        <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-base sm:text-lg font-bold text-primary tracking-tight">
              {formatPrice(product.price)}
            </div>
            {product.originalPrice && product.originalPrice > product.price && (
              <div className="text-xs text-brandText-muted line-through -mt-0.5">
                {formatPrice(product.originalPrice)}
              </div>
            )}
          </div>

          {/* Add to Cart CTA */}
          <button
            onClick={handleAddToCart}
            disabled={isAdding}
            className={`px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-full text-xs font-semibold transition-all duration-300 flex items-center gap-1.5 shadow-xs ${
              isAdding
                ? 'bg-emerald-600 text-white'
                : 'bg-primary text-secondary-light hover:bg-primary-dark hover:shadow-soft active:scale-95'
            }`}
            aria-label={`Add ${product.name} to cart`}
          >
            {isAdding ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
