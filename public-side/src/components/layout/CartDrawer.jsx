import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Truck, Info } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/formatters';
import { Link } from 'react-router-dom';

export const CartDrawer = () => {
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    removeFromCart,
    updateQuantity,
    cartSubtotal,
    freeDeliveryThreshold,
  } = useCart();

  if (!isCartOpen) return null;

  const progressPercent = Math.min(
    100,
    Math.round((cartSubtotal / freeDeliveryThreshold) * 100)
  );
  const remainingForFree = Math.max(0, freeDeliveryThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-[#FAF9F6]">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-primary" />
              <h3 className="font-serif text-lg font-bold text-primary">
                Your Shopping Bag ({cartItems.reduce((a, b) => a + b.quantity, 0)})
              </h3>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-brandText-muted hover:text-brandText rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Close cart drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Meter */}
          <div className="px-5 py-3.5 bg-secondary-light border-b border-secondary-dark/20 text-xs">
            <div className="flex items-center gap-2 text-brandText mb-1.5 font-medium">
              <Truck className="w-4 h-4 text-primary" />
              {remainingForFree > 0 ? (
                <span>
                  Add <strong className="text-primary">{formatPrice(remainingForFree)}</strong> more for{' '}
                  <strong className="text-primary">Free White Glove Delivery</strong>
                </span>
              ) : (
                <span className="text-emerald-800 font-semibold">
                  You unlocked Complimentary White Glove Delivery!
                </span>
              )}
            </div>
            <div className="w-full bg-secondary-dark/30 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-gray-100">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-secondary-light flex items-center justify-center text-primary/60 mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="font-serif text-lg font-semibold text-brandText">
                  Your bag is empty
                </h4>
                <p className="text-sm text-brandText-muted mt-1 max-w-xs">
                  Discover thoughtfully crafted furniture to bring warmth and beauty into your home.
                </p>
                <Link
                  to="/shop"
                  onClick={() => setIsCartOpen(false)}
                  className="mt-6 btn-primary"
                >
                  Explore Collection
                </Link>
              </div>
            ) : (
              cartItems.map((item) => {
                const lineKey = item.cartLineId || item.id;
                return (
                  <div key={lineKey} className="py-4 flex gap-4">
                    <Link
                      to={`/product/${item.id}`}
                      onClick={() => setIsCartOpen(false)}
                      className="flex-shrink-0 group"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-20 object-cover rounded-xl bg-gray-50 group-hover:opacity-90 transition-opacity"
                        onError={(e) => {
                          e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                        }}
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.id}`}
                        onClick={() => setIsCartOpen(false)}
                        className="block group"
                      >
                        <h5 className="font-medium text-sm text-brandText group-hover:text-primary truncate transition-colors">
                          {item.name}
                        </h5>
                      </Link>

                      {/* Display selected colour and material */}
                      {item.selectedColor || item.selectedMaterial ? (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-brandText-muted mt-1">
                          {item.selectedColor && (
                            <span className="font-medium text-brandText bg-secondary-light/80 px-2 py-0.5 rounded-md text-[11px]">
                              {item.selectedColor}
                            </span>
                          )}
                          {item.selectedMaterial && (
                            <span className="text-brandText-muted bg-gray-100 px-2 py-0.5 rounded-md text-[11px]">
                              {item.selectedMaterial}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-brandText-muted mt-0.5 truncate">
                          {item.material || item.categoryName}
                        </p>
                      )}

                      <div className="text-sm font-semibold text-primary mt-1.5">
                        {formatPrice(item.price)}
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        {/* Quantity Controls */}
                        <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                          <button
                            onClick={() => updateQuantity(lineKey, -1)}
                            className="p-1 hover:bg-gray-100 text-brandText"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold text-brandText">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(lineKey, 1)}
                            className="p-1 hover:bg-gray-100 text-brandText"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Remove Button */}
                        <button
                          onClick={() => removeFromCart(lineKey)}
                          className="text-gray-400 hover:text-red-500 p-1 transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Cart Footer */}
          {cartItems.length > 0 && (
            <div className="p-5 border-t border-gray-100 bg-[#FAF9F6] space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-brandText-muted">
                  <span>Subtotal</span>
                  <span className="font-semibold text-brandText">
                    {formatPrice(cartSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-brandText-muted text-xs">
                  <span>White Glove Delivery</span>
                  <span>{cartSubtotal >= freeDeliveryThreshold ? 'FREE' : 'Calculated at checkout'}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-primary pt-2 border-t border-gray-200">
                  <span>Estimated Total</span>
                  <span>{formatPrice(cartSubtotal)}</span>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <Link
                  to="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 group text-sm font-semibold shadow-soft"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  to="/cart"
                  onClick={() => setIsCartOpen(false)}
                  className="w-full btn-secondary py-3 flex items-center justify-center gap-2 text-xs font-semibold border border-gray-200 hover:border-gray-300"
                >
                  <span>View Full Shopping Bag</span>
                </Link>

                <p className="text-center text-[11px] text-brandText-muted mt-1">
                  Complimentary 10-Year Framework Warranty included
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
