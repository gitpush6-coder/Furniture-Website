import { clientsClaim } from 'workbox-core';
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  matchPrecache,
} from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import {
  CacheFirst,
  NetworkFirst,
  NetworkOnly,
  StaleWhileRevalidate,
} from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

/**
 * AP Furniture Custom Service Worker (Workbox InjectManifest)
 *
 * Caching strategy:
 * - Precache: App shell HTML/JS/CSS, SVG branding, PNG app icons, and static /offline.html
 * - Navigation: Network-first (4s timeout) backed by static shell or /offline.html fallback
 * - Public images (/images/*): Bounded CacheFirst (max 80 entries, 30 days)
 * - Google Fonts: StaleWhileRevalidate CSS / CacheFirst webfonts (1 year)
 * - Firebase Auth, Firestore, tokens, non-GET requests: STRICT NetworkOnly (never cached)
 */

// Activate waiting worker only when explicitly confirmed by the user (Update Now)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

clientsClaim();
cleanupOutdatedCaches();

// Precache Vite build assets + static icons + /offline.html
precacheAndRoute(self.__WB_MANIFEST || []);

const NEVER_CACHE_HOSTS = new Set([
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebase.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'www.googleapis.com',
  'apis.google.com',
  'accounts.google.com',
]);

const isFirebaseOrAuthRequest = (url) =>
  NEVER_CACHE_HOSTS.has(url.hostname) ||
  url.pathname.startsWith('/__/') ||
  url.pathname.startsWith('/identitytoolkit') ||
  url.pathname.startsWith('/securetoken') ||
  url.pathname.startsWith('/google.firestore');

const isAdminPathRequest = (url) =>
  url.origin === self.location.origin &&
  (url.pathname === '/admin' || url.pathname.startsWith('/admin/'));

// 1. Strict NetworkOnly boundary for all Firebase Auth / Firestore / Token / Admin portal requests
registerRoute(
  ({ url }) => isFirebaseOrAuthRequest(url) || isAdminPathRequest(url),
  new NetworkOnly()
);

// 2. Navigation requests: NetworkFirst with cached shell or static /offline.html fallback
const navigationHandler = new NetworkFirst({
  cacheName: 'ap-navigation-shell-v1',
  networkTimeoutSeconds: 4,
  plugins: [
    new CacheableResponsePlugin({ statuses: [200] }),
    new ExpirationPlugin({
      maxEntries: 25,
      maxAgeSeconds: 60 * 60 * 24 * 7,
      purgeOnQuotaError: true,
    }),
  ],
});

registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    request.mode === 'navigate' &&
    !isFirebaseOrAuthRequest(url) &&
    !isAdminPathRequest(url),
  async ({ event, request, url }) => {
    // Serving static /offline.html explicitly when requested
    if (url.pathname === '/offline.html') {
      const precachedOffline = await matchPrecache('/offline.html');
      if (precachedOffline) return precachedOffline;
    }

    try {
      const response = await navigationHandler.handle({ event, request });
      if (response) return response;
    } catch {
      // Offline & route document not previously cached -> fall back to static offline page
    }

    const fallback = await matchPrecache('/offline.html');
    if (fallback) return fallback;
    return Response.error();
  }
);

// 3. Google Fonts CSS (StaleWhileRevalidate) & font files (bounded CacheFirst)
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({
    cacheName: 'ap-google-fonts-css-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'ap-google-fonts-webfonts-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// 4. Bounded CacheFirst for public catalogue / decorative storefront imagery
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === self.location.origin &&
    url.pathname.startsWith('/images/') &&
    (request.destination === 'image' || /\.(?:png|jpe?g|webp|svg|avif)$/i.test(url.pathname)),
  new CacheFirst({
    cacheName: 'ap-public-images-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 30,
        purgeOnQuotaError: true,
      }),
    ],
  })
);
