import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronRight,
  Heart,
  ShoppingBag,
  Zap,
  Check,
  CheckCircle2,
  Sparkles,
  Ruler,
  Palette,
  Truck,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { CatalogStatusState } from '../components/common/CatalogStatusState';
import { formatPrice, calculateDiscount } from '../utils/formatters';
import { RatingStars } from '../components/common/RatingStars';
import { Badge } from '../components/common/Badge';
import { ProductGallery } from '../components/products/ProductGallery';
import { ProductCard } from '../components/products/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';

export const ProductDetailPage = () => {
  const { id } = useParams();
  const {
    getProductById,
    getRelatedProducts,
    loading: catalogLoading,
    error: catalogError,
    refreshCatalog,
  } = useCatalog();
  const product = useMemo(() => getProductById(id), [getProductById, id]);

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Variant States
  const [selectedColor, setSelectedColor] = useState(() => {
    return product?.colors?.[0] || (product?.color ? { name: product.color } : null);
  });

  const [selectedMaterial, setSelectedMaterial] = useState(() => {
    return product?.materials?.[0] || (product?.material ? { name: product.material } : null);
  });

  const { addToCart, setIsCartOpen } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToast } = useToast();

  // Reset variant selection and quantity when navigated to another product or catalog loads
  useEffect(() => {
    if (product) {
      setSelectedColor(product.colors?.[0] || (product.color ? { name: product.color } : null));
      setSelectedMaterial(product.materials?.[0] || (product.material ? { name: product.material } : null));
      setQuantity(1);
    }
  }, [id, product]);

  // Set document title
  useEffect(() => {
    if (product) {
      document.title = `${product.name} | AP Furniture`;
    } else if (!catalogLoading) {
      document.title = 'Product Not Found | AP Furniture';
    }
  }, [product, catalogLoading]);

  // Keep hook order consistent across loading -> loaded transitions
  const activeVariant = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) return null;
    return (
      product.variants.find((v) => {
        const matchColor = !selectedColor || v.color.toLowerCase() === selectedColor.name.toLowerCase();
        const matchMaterial = !selectedMaterial || v.material.toLowerCase() === selectedMaterial.name.toLowerCase();
        return matchColor && matchMaterial;
      }) || null
    );
  }, [product, selectedColor, selectedMaterial]);

  const isValidCombination = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) return true;
    return Boolean(activeVariant);
  }, [product, activeVariant]);

  if (catalogLoading) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-12">
        <div className="container-custom">
          <CatalogStatusState loading skeletonCount={4} />
        </div>
      </main>
    );
  }

  if (catalogError && !product) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom px-4">
          <CatalogStatusState error={catalogError} onRetry={refreshCatalog} />
        </div>
      </main>
    );
  }

  // Handle Product Not Found (or Hidden / Archived in Admin)
  if (!product) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-xl text-center px-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-secondary-light flex items-center justify-center text-primary/70 mb-6 shadow-soft">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Catalogue Notice
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
            Piece Not Found
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
            The furniture piece you are looking for may have been moved, renamed, or is currently unavailable in our catalog.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/shop" className="btn-primary w-full sm:w-auto px-8 py-3.5">
              Explore Master Catalog
            </Link>
            <Link
              to="/"
              className="btn-secondary w-full sm:w-auto px-8 py-3.5 border border-gray-200"
            >
              Return to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Compatibility helpers
  const isMaterialAvailableWithColor = (matName, colName) => {
    if (!product.variants || product.variants.length === 0) return true;
    return product.variants.some(
      (v) =>
        v.material.toLowerCase() === matName.toLowerCase() &&
        (!colName || v.color.toLowerCase() === colName.toLowerCase())
    );
  };

  const isColorAvailableWithMaterial = (colName, matName) => {
    if (!product.variants || product.variants.length === 0) return true;
    return product.variants.some(
      (v) =>
        v.color.toLowerCase() === colName.toLowerCase() &&
        (!matName || v.material.toLowerCase() === matName.toLowerCase())
    );
  };

  // Dynamic pricing, image and stock from active variant or product defaults
  const activePrice = activeVariant?.price ?? product.price;
  const activeOriginalPrice = activeVariant?.originalPrice ?? product.originalPrice;
  const activeImage = activeVariant?.image || selectedColor?.image || product.image;
  const activeInStock = activeVariant ? activeVariant.inStock !== false : product.inStock !== false;

  const isLiked = isInWishlist(product.id);
  const discountPercent = calculateDiscount(activeOriginalPrice, activePrice);
  const savings = activeOriginalPrice && activeOriginalPrice > activePrice ? activeOriginalPrice - activePrice : 0;

  const sku = product.sku || product.id.toUpperCase();
  const relatedProducts = getRelatedProducts(product.id, product.category, 4);

  const hasMultipleColors = Boolean(product.colors && product.colors.length > 1);
  const hasMultipleMaterials = Boolean(product.materials && product.materials.length > 1);

  const handleQuantityChange = (delta) => {
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  const handleAddToCart = () => {
    if (!isValidCombination) return;
    setIsAdding(true);
    addToCart(product, quantity, {
      selectedColor: selectedColor?.name,
      selectedMaterial: selectedMaterial?.name,
      price: activePrice,
      originalPrice: activeOriginalPrice,
      image: activeImage,
    });
    const variantDesc = [selectedColor?.name, selectedMaterial?.name].filter(Boolean).join(' • ');
    addToast({
      title: 'Added to Shopping Bag',
      message: `${quantity}× ${product.name}${variantDesc ? ` (${variantDesc})` : ''} added.`,
      type: 'cart',
    });
    setTimeout(() => {
      setIsAdding(false);
    }, 800);
  };

  const handleBuyNow = () => {
    if (!isValidCombination) return;
    addToCart(product, quantity, {
      selectedColor: selectedColor?.name,
      selectedMaterial: selectedMaterial?.name,
      price: activePrice,
      originalPrice: activeOriginalPrice,
      image: activeImage,
    });
    const variantDesc = [selectedColor?.name, selectedMaterial?.name].filter(Boolean).join(' • ');
    addToast({
      title: 'Added to Shopping Bag',
      message: `${quantity}× ${product.name}${variantDesc ? ` (${variantDesc})` : ''} added.`,
      type: 'cart',
    });
    setIsCartOpen(true);
  };

  const handleWishlistToggle = () => {
    const added = toggleWishlist(product);
    addToast({
      title: added ? 'Saved to Wishlist' : 'Removed from Wishlist',
      message: `${product.name} ${added ? 'added to your favorites' : 'removed'}.`,
      type: 'wishlist',
    });
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-6 sm:py-10">
      <div className="container-custom">
        {/* Breadcrumbs Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-brandText-muted mb-6 sm:mb-8 overflow-x-auto whitespace-nowrap pb-1 scrollbar-none"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
          <Link to="/shop" className="hover:text-primary transition-colors">
            Shop
          </Link>
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
          <Link
            to={`/shop?category=${product.category}`}
            className="hover:text-primary transition-colors"
          >
            {product.categoryName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
          <span className="text-brandText font-medium truncate max-w-xs sm:max-w-md">
            {product.name}
          </span>
        </nav>

        {/* Main Product Showcase Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 bg-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-gray-100 shadow-soft">
          {/* Left Column: Product Gallery */}
          <div className="lg:col-span-6 xl:col-span-7">
            <ProductGallery product={product} activeVariantImage={activeImage} />
          </div>

          {/* Right Column: Product Info & Purchase Box */}
          <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between">
            <div className="space-y-5">
              {/* Category & Inventory Status */}
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/shop?category=${product.category}`}
                  className="text-xs font-bold uppercase tracking-[0.18em] text-accent hover:text-primary transition-colors"
                >
                  {product.categoryName}
                </Link>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
                    activeInStock && isValidCombination
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {activeInStock && isValidCombination ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>In Stock</span>
                    </>
                  ) : (
                    <span>Currently Unavailable</span>
                  )}
                </span>
              </div>

              {/* Title & SKU */}
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-primary tracking-tight leading-tight">
                  {product.name}
                </h1>
                <div className="flex items-center gap-3 mt-2 text-xs text-brandText-muted">
                  <span className="font-mono uppercase tracking-wider font-semibold">
                    SKU: {sku}
                  </span>
                </div>
              </div>

              {/* Rating and Reviews */}
              <div className="flex items-center gap-2 pt-1">
                <RatingStars
                  rating={product.rating || 5}
                  reviewsCount={product.reviewsCount}
                  size="md"
                />
              </div>

              {/* Price & Savings Block */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F6] border border-gray-100">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-bold text-primary tracking-tight">
                    {formatPrice(activePrice)}
                  </span>

                  {activeOriginalPrice && activeOriginalPrice > activePrice && (
                    <span className="text-base sm:text-lg text-brandText-muted line-through">
                      {formatPrice(activeOriginalPrice)}
                    </span>
                  )}

                  {discountPercent > 0 && (
                    <Badge variant="discount" className="bg-red-500 text-white font-bold">
                      {discountPercent}% OFF
                    </Badge>
                  )}
                </div>

                {savings > 0 && (
                  <div className="mt-2 text-xs font-semibold text-emerald-800">
                    You save {formatPrice(savings)} on this piece
                  </div>
                )}

                <div className="text-[11px] text-brandText-muted mt-1.5">
                  Inclusive of all taxes • Authentic AP Studio Craftsmanship
                </div>
              </div>

              {/* ==================== COLOUR SELECTOR ==================== */}
              {product.colors && product.colors.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-brandText-muted">
                      Colour
                    </span>
                    <span className="font-semibold text-brandText">
                      {selectedColor?.name || 'Standard'}
                    </span>
                  </div>

                  {hasMultipleColors ? (
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {product.colors.map((c) => {
                        const isSelected = selectedColor?.name === c.name;
                        const isCompatible = isColorAvailableWithMaterial(c.name, selectedMaterial?.name);

                        return (
                          <button
                            key={c.id || c.name}
                            type="button"
                            onClick={() => {
                              if (isCompatible) setSelectedColor(c);
                            }}
                            disabled={!isCompatible}
                            title={isCompatible ? c.name : `${c.name} (Unavailable with chosen material)`}
                            aria-label={`Select colour ${c.name}`}
                            aria-pressed={isSelected}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-all ${
                              isSelected
                                ? 'border-primary ring-2 ring-primary ring-offset-2 scale-105 shadow-xs bg-white font-semibold'
                                : isCompatible
                                ? 'border-gray-200 hover:border-gray-400 bg-white text-brandText'
                                : 'opacity-35 border-dashed border-gray-300 cursor-not-allowed bg-gray-50 text-gray-400'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-black/10 shadow-inner flex-shrink-0"
                              style={{ backgroundColor: c.value }}
                            />
                            <span>{c.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-brandText font-medium bg-gray-50/80 p-2.5 rounded-xl border border-gray-100 flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-black/10 flex-shrink-0"
                        style={{ backgroundColor: product.colors[0].value || '#A87B4F' }}
                      />
                      <span>{product.colors[0].name}</span>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== MATERIAL SELECTOR ==================== */}
              {product.materials && product.materials.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-brandText-muted">
                      Material
                    </span>
                    <span className="font-semibold text-brandText">
                      {selectedMaterial?.name || 'Standard'}
                    </span>
                  </div>

                  {hasMultipleMaterials ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {product.materials.map((m) => {
                        const isSelected = selectedMaterial?.name === m.name;
                        const isCompatible = isMaterialAvailableWithColor(m.name, selectedColor?.name);

                        // Check variant pricing for material
                        const matVariant = product.variants?.find(
                          (v) =>
                            v.material.toLowerCase() === m.name.toLowerCase() &&
                            (!selectedColor || v.color.toLowerCase() === selectedColor.name.toLowerCase())
                        );
                        const matPrice = matVariant?.price;

                        return (
                          <button
                            key={m.id || m.name}
                            type="button"
                            onClick={() => {
                              if (isCompatible) setSelectedMaterial(m);
                            }}
                            disabled={!isCompatible}
                            aria-label={`Select material ${m.name}`}
                            aria-pressed={isSelected}
                            className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                              isSelected
                                ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary/20 shadow-xs'
                                : isCompatible
                                ? 'border-gray-200 hover:border-gray-400 bg-white text-brandText'
                                : 'opacity-40 border-dashed border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold">{m.name}</span>
                              {isSelected && <Check className="w-4 h-4 text-primary" />}
                            </div>
                            {matPrice && matPrice !== product.price && isCompatible && (
                              <span className="text-[11px] text-primary/80 font-medium mt-1">
                                {formatPrice(matPrice)}
                              </span>
                            )}
                            {!isCompatible && (
                              <span className="text-[10px] text-gray-400 mt-1">
                                Not offered in {selectedColor?.name}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs text-brandText font-medium bg-gray-50/80 p-2.5 rounded-xl border border-gray-100">
                      <span>{product.materials[0].name}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Invalid combination message */}
              {!isValidCombination && (
                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>
                    This colour and material combination is currently not offered. Please select another pairing.
                  </span>
                </div>
              )}

              {/* Description */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-brandText-muted mb-1.5">
                  Design Overview
                </h3>
                <p className="text-sm sm:text-base text-brandText/85 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Specifications Block */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brandText-muted">
                  Specifications
                </h3>
                <div className="grid grid-cols-1 gap-2.5 text-xs sm:text-sm">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50/80 border border-gray-100">
                    <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-brandText">Material: </span>
                      <span className="text-brandText-muted">
                        {selectedMaterial?.name || product.material}
                      </span>
                    </div>
                  </div>

                  {product.dimensions && (
                    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50/80 border border-gray-100">
                      <Ruler className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-brandText">Dimensions: </span>
                        <span className="text-brandText-muted">{product.dimensions}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50/80 border border-gray-100">
                    <Palette className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-brandText">Finish / Colour: </span>
                      <span className="text-brandText-muted">
                        {selectedColor?.name || product.color}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Buying & Quantity Controls */}
            <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold uppercase tracking-wider text-brandText-muted">
                  Quantity
                </span>

                {/* Quantity Stepper */}
                <div className="flex items-center border border-gray-200 rounded-full bg-[#FAF9F6] px-2 py-1">
                  <button
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1 || !isValidCombination}
                    className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-sm font-semibold text-brandText disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-brandText">
                    {quantity}
                  </span>
                  <button
                    onClick={() => handleQuantityChange(1)}
                    disabled={!isValidCombination}
                    className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-sm font-semibold text-brandText disabled:opacity-40 transition-colors"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                {/* Wishlist Button */}
                <button
                  onClick={handleWishlistToggle}
                  className={`ml-auto p-3 rounded-full border transition-all ${
                    isLiked
                      ? 'border-red-300 bg-red-50 text-red-500 shadow-xs'
                      : 'border-gray-200 text-brandText hover:border-primary hover:text-primary bg-white'
                  }`}
                  aria-label={isLiked ? 'Remove from Wishlist' : 'Save to Wishlist'}
                  title={isLiked ? 'In your wishlist' : 'Save to wishlist'}
                >
                  <Heart className={`w-5 h-5 transition-transform ${isLiked ? 'fill-current scale-110' : ''}`} />
                </button>
              </div>

              {/* Action CTAs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {/* Add to Bag */}
                <button
                  onClick={handleAddToCart}
                  disabled={isAdding || !isValidCombination}
                  className={`btn-primary py-3.5 flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${
                    isAdding ? 'bg-emerald-600' : ''
                  }`}
                >
                  {isAdding ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : !isValidCombination ? (
                    <span>Unavailable Pairing</span>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add to Bag</span>
                    </>
                  )}
                </button>

                {/* Buy Now */}
                <button
                  onClick={handleBuyNow}
                  disabled={!isValidCombination}
                  className="btn-accent py-3.5 flex items-center justify-center gap-2 text-sm font-semibold bg-[#B99A62] hover:bg-[#A38550] text-white shadow-soft transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Zap className="w-4 h-4" />
                  <span>Buy Now</span>
                </button>
              </div>

              {/* Studio Assurance Notes */}
              <div className="pt-4 grid grid-cols-2 gap-3 text-xs text-brandText-muted">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-primary flex-shrink-0" />
                  <span>White Glove Delivery</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0" />
                  <span>10-Year Framework</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 sm:mt-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                  Curated Pairings
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mt-1">
                  Related Pieces
                </h2>
                <p className="text-brandText-muted text-xs sm:text-sm mt-1">
                  More thoughtfully designed items from the {product.categoryName} collection.
                </p>
              </div>
              <Link
                to={`/shop?category=${product.category}`}
                className="text-xs sm:text-sm font-semibold text-primary hover:text-accent transition-colors flex items-center gap-1"
              >
                <span>View all {product.categoryName}</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Quick View Modal for Related Products */}
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          isOpen={Boolean(quickViewProduct)}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </main>
  );
};
