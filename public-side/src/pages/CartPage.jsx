import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Truck,
  ShieldCheck,
  ArrowLeft,
  Heart,
  Info,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/formatters';

export const CartPage = () => {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    cartSubtotal,
    cartCount,
    freeDeliveryThreshold,
  } = useCart();

  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToast } = useToast();

  useEffect(() => {
    document.title = `Shopping Bag (${cartCount}) | AP Furniture`;
  }, [cartCount]);

  const progressPercent = Math.min(
    100,
    Math.round((cartSubtotal / freeDeliveryThreshold) * 100)
  );
  const remainingForFree = Math.max(0, freeDeliveryThreshold - cartSubtotal);

  const handleRemove = (lineKey, itemName) => {
    removeFromCart(lineKey);
    addToast({
      title: 'Removed from Bag',
      message: `${itemName} was removed from your shopping bag.`,
      type: 'cart',
    });
  };

  const handleMoveToWishlist = (item) => {
    const lineKey = item.cartLineId || item.id;
    removeFromCart(lineKey);
    if (!isInWishlist(item.id)) {
      toggleWishlist(item);
    }
    addToast({
      title: 'Moved to Wishlist',
      message: `${item.name} moved to your saved creations.`,
      type: 'wishlist',
    });
  };


  return (
    <main className="min-h-screen bg-[#FAF9F6] py-8 sm:py-12">
      <div className="container-custom">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-brandText-muted mb-6 sm:mb-8"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <Link to="/shop" className="hover:text-primary transition-colors">
            Shop
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-brandText font-medium">Shopping Bag</span>
        </nav>

        {/* Page Header */}
        <div className="border-b border-gray-200/60 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <ShoppingBag className="w-4 h-4 text-primary" />
              <span>Review Your Selection</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
              Shopping Bag ({cartCount})
            </h1>
          </div>
          <Link
            to="/shop"
            className="text-xs sm:text-sm font-semibold text-primary hover:text-accent transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {/* Empty Cart View */}
        {cartItems.length === 0 ? (
          <div className="max-w-xl mx-auto text-center py-16 px-6 bg-white rounded-3xl border border-gray-200/70 shadow-soft">
            <div className="w-20 h-20 rounded-3xl bg-secondary-light flex items-center justify-center text-primary/70 mx-auto mb-6 shadow-xs">
              <ShoppingBag className="w-10 h-10" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brandText">
              Your shopping bag is empty
            </h2>
            <p className="text-sm sm:text-base text-brandText-muted mt-3 max-w-md mx-auto leading-relaxed">
              Discover thoughtfully crafted living, dining, and bedroom furniture designed to bring enduring comfort to your home.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/shop" className="btn-primary w-full sm:w-auto px-8 py-3.5 inline-flex items-center justify-center gap-2">
                <span>Explore Master Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/categories"
                className="btn-secondary w-full sm:w-auto px-8 py-3.5 border border-gray-200"
              >
                Browse Categories
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column: Cart Items List */}
            <div className="lg:col-span-8 space-y-4">
              {/* Delivery Progress Bar */}
              <div className="bg-white p-5 rounded-3xl border border-gray-200/70 shadow-soft">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-brandText mb-2">
                  <Truck className="w-4 h-4 text-primary flex-shrink-0" />
                  {remainingForFree > 0 ? (
                    <span>
                      Add <strong className="text-primary">{formatPrice(remainingForFree)}</strong> more to unlock{' '}
                      <strong className="text-primary">Free White Glove Delivery</strong>
                    </span>
                  ) : (
                    <span className="text-emerald-800 font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Complimentary White Glove Delivery Unlocked!
                    </span>
                  )}
                </div>
                <div className="w-full bg-secondary-dark/30 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary h-full transition-all duration-500 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Items Card List */}
              <div className="bg-white rounded-3xl border border-gray-200/70 shadow-soft divide-y divide-gray-100 overflow-hidden">
                {cartItems.map((item) => {
                  const lineKey = item.cartLineId || item.id;
                  const itemSubtotal = item.price * item.quantity;
                  const sku = item.sku || item.id.toUpperCase();

                  return (
                    <article
                      key={lineKey}
                      className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5 transition-colors hover:bg-gray-50/40"
                    >
                      {/* Product Thumbnail */}
                      <Link
                        to={`/product/${item.id}`}
                        className="flex-shrink-0 self-center sm:self-start w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-[#F7F5F0] border border-gray-100 group"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          onError={(e) => {
                            e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                          }}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      </Link>

                      {/* Product Info & Controls */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Link
                                to={`/product/${item.id}`}
                                className="font-serif text-base sm:text-lg font-bold text-brandText hover:text-primary transition-colors line-clamp-1"
                              >
                                {item.name}
                              </Link>
                              <span className="text-[11px] font-mono uppercase tracking-wider text-brandText-muted block mt-0.5">
                                SKU: {sku}
                              </span>
                            </div>

                            {/* Item Subtotal on larger screens */}
                            <div className="text-right">
                              <span className="text-base sm:text-lg font-bold text-primary block">
                                {formatPrice(itemSubtotal)}
                              </span>
                              {item.quantity > 1 && (
                                <span className="text-[11px] text-brandText-muted block">
                                  {formatPrice(item.price)} each
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Selected Variant Chips */}
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            {item.selectedColor && (
                              <span className="inline-flex items-center gap-1.5 text-xs bg-secondary-light/70 text-brandText font-medium px-2.5 py-1 rounded-lg">
                                <span className="w-2 h-2 rounded-full bg-primary/40" />
                                <span>Colour: {item.selectedColor}</span>
                              </span>
                            )}
                            {item.selectedMaterial && (
                              <span className="inline-flex items-center gap-1.5 text-xs bg-gray-100 text-brandText font-medium px-2.5 py-1 rounded-lg">
                                <span>Material: {item.selectedMaterial}</span>
                              </span>
                            )}
                            {!item.selectedColor && !item.selectedMaterial && item.material && (
                              <span className="text-xs text-brandText-muted">
                                {item.material}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Bottom Row: Quantity Stepper & Removal */}
                        <div className="flex items-center justify-between mt-5 pt-3 border-t border-gray-100 gap-4">
                          {/* Quantity Controls */}
                          <div className="flex items-center border border-gray-200 rounded-full bg-[#FAF9F6] px-2 py-1">
                            <button
                              onClick={() => updateQuantity(lineKey, -1)}
                              disabled={item.quantity <= 1}
                              className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center text-xs font-semibold text-brandText disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                              aria-label={`Decrease quantity of ${item.name}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold text-brandText">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(lineKey, 1)}
                              className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center text-xs font-semibold text-brandText transition-colors"
                              aria-label={`Increase quantity of ${item.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Move to Wishlist & Remove Buttons */}
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleMoveToWishlist(item)}
                              className="text-xs font-medium text-brandText-muted hover:text-primary px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-1.5"
                              title="Move to saved wishlist"
                            >
                              <Heart className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Save for Later</span>
                            </button>
                            <button
                              onClick={() => handleRemove(lineKey, item.name)}
                              className="text-xs font-medium text-gray-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1"
                              aria-label={`Remove ${item.name} from cart`}
                            >
                              <Trash2 className="w-4 h-4" />
                              <span className="hidden sm:inline">Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Order Summary (Sticky) */}
            <div className="lg:col-span-4 sticky top-24">
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/70 shadow-soft space-y-5">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">
                  Order Summary
                </h2>

                {/* Price Breakdown */}
                <div className="space-y-3 text-sm text-brandText divide-y divide-gray-100">
                  <div className="flex justify-between pt-1">
                    <span className="text-brandText-muted">Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})</span>
                    <span className="font-semibold text-brandText">{formatPrice(cartSubtotal)}</span>
                  </div>

                  <div className="flex justify-between pt-3">
                    <span className="text-brandText-muted">White Glove Delivery</span>
                    {cartSubtotal >= freeDeliveryThreshold ? (
                      <span className="font-bold text-emerald-700">FREE</span>
                    ) : (
                      <span className="text-xs font-medium text-brandText-muted bg-gray-100 px-2 py-0.5 rounded-md">
                        Calculated at checkout
                      </span>
                    )}
                  </div>

                  <div className="flex justify-between text-lg font-bold text-primary pt-3 border-t border-gray-200">
                    <span>Estimated Total</span>
                    <span>{formatPrice(cartSubtotal)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-brandText-muted leading-relaxed">
                  Delivery and applicable state taxes will be verified during checkout. Includes standard 10-Year Framework Warranty.
                </p>

                {/* Checkout CTA */}
                <div className="space-y-3 pt-2">
                  <Link
                    to="/checkout"
                    className="w-full btn-primary py-4 flex items-center justify-center gap-2 group text-sm font-semibold shadow-soft text-center"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>

                  <Link
                    to="/shop"
                    className="w-full btn-secondary py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border border-gray-200"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Continue Shopping</span>
                  </Link>
                </div>

                {/* Value Assurances */}
                <div className="pt-4 border-t border-gray-100 space-y-2.5 text-xs text-brandText-muted">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-primary flex-shrink-0" />
                    <span>Complimentary White Glove Delivery on orders ₹9,999+</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0" />
                    <span>10-Year Comprehensive Structural Warranty</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary flex-shrink-0" />
                    <span>Kiln-Dried Hardwood & Zero-VOC Wax Oils</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
