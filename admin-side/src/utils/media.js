const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><rect width="800" height="600" fill="#EAE4D8"/><rect x="40" y="40" width="720" height="520" rx="16" fill="#FAF9F6" stroke="#B99A62" stroke-width="2" stroke-opacity="0.35"/><circle cx="400" cy="240" r="80" fill="#244B3C" fill-opacity="0.08"/><path d="M360 280 L440 280 L440 220 C440 198 422 180 400 180 C378 180 360 198 360 220 Z" fill="#244B3C"/><rect x="350" y="280" width="100" height="12" rx="4" fill="#B99A62"/><path d="M370 292 L360 350 M430 292 L440 350" stroke="#244B3C" stroke-width="6" stroke-linecap="round"/><text x="400" y="400" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#244B3C">AP FURNITURE</text><text x="400" y="432" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="600" fill="#B99A62" letter-spacing="3">IMAGE UNAVAILABLE</text></svg>`;

export const ADMIN_IMAGE_FALLBACK = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  PLACEHOLDER_SVG
)}`;

const normalizeBaseUrl = (rawBase) => {
  if (!rawBase || typeof rawBase !== 'string') return '';
  const trimmed = rawBase.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed.startsWith('REPLACE_WITH_')) return '';
  return trimmed;
};

export const getConfiguredStorefrontBaseUrl = () =>
  normalizeBaseUrl(
    import.meta.env?.VITE_PUBLIC_SITE_URL || import.meta.env?.VITE_STOREFRONT_BASE_URL
  );

/**
 * Resolves stored Firestore image paths (e.g. "/images/products/ap-101.jpg" or "https://...")
 * against the configured storefront base URL without mutating Firestore records or hardcoding localhost.
 */
export const resolveStorefrontImageUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return ADMIN_IMAGE_FALLBACK;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return ADMIN_IMAGE_FALLBACK;
  }

  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const baseUrl = getConfiguredStorefrontBaseUrl();

  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
};
