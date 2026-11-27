import React, { useState, useEffect } from 'react';
import {
  ADMIN_IMAGE_FALLBACK,
  resolveStorefrontImageUrl,
} from '../../utils/media';

export const StorefrontImage = ({
  src,
  alt = 'AP Furniture item',
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
  onFallbackChange,
  ...imgProps
}) => {
  const resolved = resolveStorefrontImageUrl(src);
  const initialIsFallback = resolved === ADMIN_IMAGE_FALLBACK;

  const [currentSrc, setCurrentSrc] = useState(resolved);
  const [loaded, setLoaded] = useState(initialIsFallback);
  const [isFallback, setIsFallback] = useState(initialIsFallback);

  useEffect(() => {
    const nextResolved = resolveStorefrontImageUrl(src);
    const nextIsFallback = nextResolved === ADMIN_IMAGE_FALLBACK;
    setCurrentSrc(nextResolved);
    setIsFallback(nextIsFallback);
    setLoaded(nextIsFallback);
    onFallbackChange?.(nextIsFallback);
  }, [src, onFallbackChange]);

  const handleError = (e) => {
    // Prevent infinite onError loops if fallback itself ever errors
    if (e.currentTarget.dataset.fallbackApplied === '1' || isFallback) {
      e.currentTarget.onerror = null;
      return;
    }
    e.currentTarget.dataset.fallbackApplied = '1';
    setCurrentSrc(ADMIN_IMAGE_FALLBACK);
    setIsFallback(true);
    setLoaded(true);
    onFallbackChange?.(true);
  };

  const handleLoad = () => {
    setLoaded(true);
  };

  return (
    <div className={`relative overflow-hidden ${wrapperClassName}`}>
      {!loaded && !isFallback && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#EAE4D8]/80 animate-pulse"
        />
      )}
      <img
        src={currentSrc}
        alt={alt}
        loading={loading}
        data-fallback={isFallback ? 'true' : 'false'}
        onLoad={handleLoad}
        onError={handleError}
        className={`${className} transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        {...imgProps}
      />
    </div>
  );
};
