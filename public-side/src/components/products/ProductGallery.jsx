import React, { useState, useEffect } from 'react';
import { Badge } from '../common/Badge';
import { calculateDiscount } from '../../utils/formatters';

export const ProductGallery = ({ product, activeVariantImage }) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [hasError, setHasError] = useState({});

  // Reset active image index when product changes
  useEffect(() => {
    setActiveImageIndex(0);
    setHasError({});
  }, [product?.id]);

  if (!product) return null;

  // Collect unique valid image paths including optional admin galleryImages
  const rawImages = [
    product.image,
    product.secondaryImage,
    ...(Array.isArray(product.galleryImages) ? product.galleryImages : []),
    activeVariantImage,
  ].filter(Boolean);
  const images = Array.from(new Set(rawImages));

  // Sync with activeVariantImage if it matches one of the product's valid images
  useEffect(() => {
    if (activeVariantImage) {
      const idx = images.indexOf(activeVariantImage);
      if (idx !== -1) {
        setActiveImageIndex(idx);
      }
    }
  }, [activeVariantImage, product?.id]);

  const fallbackImage = '/images/products/ap-101-sofa-primary.jpg';
  const activeImage = hasError[activeImageIndex]
    ? fallbackImage
    : images[activeImageIndex] || product.image || fallbackImage;

  const discountPercent = calculateDiscount(product.originalPrice, product.price);

  const handleImageError = (index) => {
    setHasError((prev) => ({ ...prev, [index]: true }));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Main Showcase Image */}
      <div className="relative aspect-square sm:aspect-[4/3] lg:aspect-square w-full rounded-3xl overflow-hidden bg-[#F7F5F0] border border-gray-100 shadow-soft group">
        <img
          src={activeImage}
          alt={`${product.name} - View ${activeImageIndex + 1}`}
          onError={() => handleImageError(activeImageIndex)}
          className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Top Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2 z-10 pointer-events-none">
          {product.badge && (
            <Badge variant="primary" className="bg-white/95 backdrop-blur-md text-primary shadow-xs font-semibold">
              {product.badge}
            </Badge>
          )}
          {discountPercent > 0 && (
            <Badge variant="discount" className="bg-red-500/95 text-white border-transparent backdrop-blur-md shadow-xs">
              {discountPercent}% OFF
            </Badge>
          )}
        </div>
      </div>

      {/* Thumbnail Bar - Only rendered when multiple distinct images exist */}
      {images.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
          {images.map((img, index) => {
            const isSelected = activeImageIndex === index;
            const imgSrc = hasError[index] ? fallbackImage : img;

            return (
              <button
                key={index}
                onClick={() => setActiveImageIndex(index)}
                className={`relative flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 transition-all duration-300 bg-[#F7F5F0] focus:outline-none ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/20 scale-102 shadow-md'
                    : 'border-transparent opacity-70 hover:opacity-100 hover:border-gray-300'
                }`}
                aria-label={`View angle ${index + 1} of ${product.name}`}
              >
                <img
                  src={imgSrc}
                  alt={`Thumbnail ${index + 1}`}
                  onError={() => handleImageError(index)}
                  className="w-full h-full object-cover object-center"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
