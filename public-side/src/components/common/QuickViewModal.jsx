import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Heart, ShoppingBag, Star, Check, ShieldCheck, Truck, Ruler, Sparkles } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice, calculateDiscount } from '../../utils/formatters';
import { Badge } from './Badge';

export const QuickViewModal = ({ product, isOpen, onClose }) => {
  const [selectedQty, setSelectedQty] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isAdding, setIsAdding] = useState(false);

  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToast } = useToast();

  if (!isOpen || !product) return null;

  const isLiked = isInWishlist(product.id);
  const discountPercent = calculateDiscount(product.originalPrice, product.price);
  const images = Array.from(
    new Set(
      [
        product.image,
        product.secondaryImage,
        ...(Array.isArray(product.galleryImages) ? product.galleryImages : []),
      ].filter(Boolean)
    )
  );

  const handleAddToCart = () => {
    setIsAdding(true);
    addToCart(product, selectedQty);
    addToast({
      title: 'Added to Shopping Bag',
      message: `${selectedQty}× ${product.name} added.`,
      type: 'cart',
    });
    setTimeout(() => {
      setIsAdding(false);
      onClose();
    }, 700);
  };

  const handleWishlistToggle = () => {
    const added = toggleWishlist(product);
    addToast({
      title: added ? 'Saved to Wishlist' : 'Removed from Wishlist',
      message: `${product.name} ${added ? 'added' : 'removed'}.`,
      type: 'wishlist',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 bg-white/80 hover:bg-white text-brandText rounded-full shadow-soft transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Product Images */}
        <div className="md:w-1/2 bg-[#F6F4EE] p-6 flex flex-col justify-between">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-white shadow-xs">
            <img
              src={images[activeImageIndex] || product.image}
              alt={`${product.name} - detailed view`}
              className="w-full h-full object-cover object-center"
            />
            {product.badge && (
              <Badge variant="primary" className="absolute top-3 left-3 bg-white/90">
                {product.badge}
              </Badge>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 mt-4 justify-center">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                    activeImageIndex === idx ? 'border-primary ring-2 ring-primary/20 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  aria-label={`View angle ${idx + 1}`}
                >
                  <img src={img} alt={`Angle ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Purchase Actions */}
        <div className="md:w-1/2 p-6 sm:p-8 overflow-y-auto flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold uppercase text-brandText-muted tracking-wider">
              <span>{product.categoryName}</span>
              <span className="text-emerald-700 font-medium">In Stock • Ready to Dispatch</span>
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-brandText mt-2">
              {product.name}
            </h3>

            {/* Rating */}
            <div className="flex items-center gap-2 mt-3">
              <div className="flex text-amber-500">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(product.rating || 5)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-bold text-brandText">{product.rating || 4.9}</span>
              <span className="text-xs text-brandText-muted">({product.reviewsCount || 40} verified reviews)</span>
            </div>

            {/* Price block */}
            <div className="flex items-baseline gap-3 mt-4">
              <span className="text-2xl sm:text-3xl font-bold text-primary">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-base text-brandText-muted line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <Badge variant="discount">{discountPercent}% OFF</Badge>
                </>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-brandText-muted leading-relaxed mt-4">
              {product.description}
            </p>

            {/* Specs */}
            <div className="mt-5 space-y-2.5 text-xs text-brandText bg-secondary-light/60 p-4 rounded-2xl border border-secondary-dark/20">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                <span><strong>Materials:</strong> {product.material}</span>
              </div>
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-accent" />
                <span><strong>Dimensions:</strong> {product.dimensions}</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-accent" />
                <span><strong>White Glove:</strong> Professional Room-of-Choice Delivery</span>
              </div>
            </div>
          </div>

          {/* Quantity and Actions */}
          <div className="mt-6 pt-5 border-t border-gray-100 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-gray-200 rounded-full bg-white px-2 py-1">
                <button
                  onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-sm font-semibold"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-semibold">{selectedQty}</span>
                <button
                  onClick={() => setSelectedQty((q) => q + 1)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-sm font-semibold"
                >
                  +
                </button>
              </div>

              <button
                onClick={handleWishlistToggle}
                className={`p-3 rounded-full border transition-colors ${
                  isLiked
                    ? 'border-red-300 bg-red-50 text-red-500'
                    : 'border-gray-200 text-brandText hover:border-gray-400'
                }`}
                aria-label="Toggle Wishlist"
              >
                <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
              </button>

              <button
                onClick={handleAddToCart}
                disabled={isAdding}
                className={`flex-1 btn-primary py-3.5 flex items-center justify-center gap-2 ${
                  isAdding ? 'bg-emerald-600' : ''
                }`}
              >
                {isAdding ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Shopping Bag</span>
                  </>
                )}
              </button>
            </div>

            <Link
              to={`/product/${product.id}`}
              onClick={onClose}
              className="text-xs text-center text-brandText-muted hover:text-primary font-medium underline underline-offset-4 transition-colors pt-1"
            >
              View Full Product Specifications & Dimensions →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
