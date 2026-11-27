import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';

/**
 * AP Furniture - Live Cloud Firestore Product & Category Catalog Service
 * Reads visible products and visible categories strictly from Cloud Firestore.
 * Never falls back silently to static catalog data if Firestore fails or is empty.
 */

export const ROOM_INSPIRATIONS = [
  {
    id: 'look-1',
    title: 'The Organic Minimalist Haven',
    tagline: 'Warm living with earthy neutrals & sculpted timber',
    image: '/images/inspiration/inspiration-organic-living.jpg',
    productsCount: 8,
    designer: 'Ar. Ananya Sen',
    location: 'Bangalore Studio Apartment',
  },
  {
    id: 'look-2',
    title: 'Scandinavian Sunlit Dining',
    tagline: 'Airy brightness, solid oak, and natural cane accents',
    image: '/images/inspiration/inspiration-scandi-dining.jpg',
    productsCount: 6,
    designer: 'Studio Nordique & AP',
    location: 'Gurugram Penthouse',
  },
  {
    id: 'look-3',
    title: 'Japandi Serenity Bedroom',
    tagline: 'Low-profile timber, woven linen, and diffuse light',
    image: '/images/inspiration/inspiration-japandi-bedroom.jpg',
    productsCount: 7,
    designer: 'Kengo Takahashi',
    location: 'Alibaug Coastal Villa',
  },
];

export const WHY_CHOOSE_US = [
  {
    icon: 'Hammer',
    title: 'Master Craftsman Joinery',
    description: 'Every piece is constructed using traditional mortise-and-tenon joints and sustainably sourced solid hardwoods.',
  },
  {
    icon: 'ShieldCheck',
    title: '10-Year Structural Warranty',
    description: 'We back our structural frames and kiln-dried timber with a comprehensive 10-year peace-of-mind guarantee.',
  },
  {
    icon: 'Leaf',
    title: 'FSC-Certified & Eco-Conscious',
    description: '100% of our wood originates from responsibly managed forests, finished with zero-VOC organic wax oils.',
  },
  {
    icon: 'Truck',
    title: 'White Glove Installation',
    description: 'Complimentary delivery, room-of-choice placement, unboxing, and meticulous assembly by trained AP specialists.',
  },
];

const ensureCatalogDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check public-side/.env.local.'
    );
  }
};

export const formatCatalogError = (error, fallbackMessage) => {
  const code = error?.code || '';
  if (code === 'permission-denied') {
    return 'Unable to load the storefront catalogue due to Firestore security permissions.';
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return 'Unable to reach Cloud Firestore right now. Please check your internet connection and try again.';
  }
  if (code === 'failed-precondition') {
    return 'A Firestore index or configuration prerequisite is pending for the storefront catalogue.';
  }
  return error?.message || fallbackMessage || 'Unable to load storefront catalogue from Firestore.';
};

const normalizeProductDoc = (docSnap) => {
  const data = docSnap.data();
  return {
    id: data.id || docSnap.id,
    ...data,
  };
};

const normalizeCategoryDoc = (docSnap) => {
  const data = docSnap.data();
  return {
    id: data.id || docSnap.id,
    ...data,
  };
};

const sortProductsList = (items) =>
  [...items].sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')));

const sortCategoriesList = (items, products = []) => {
  const counts = {};
  products.forEach((p) => {
    if (p.category) counts[p.category] = (counts[p.category] || 0) + 1;
  });
  return [...items]
    .map((cat) => ({
      ...cat,
      itemCount: products.length > 0 ? (counts[cat.id] ?? 0) : Number(cat.itemCount || 0),
    }))
    .sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id)));
};

export const fetchVisibleProducts = async () => {
  ensureCatalogDb();
  try {
    const snap = await getDocs(
      query(collection(db, 'products'), where('visible', '==', true))
    );
    return sortProductsList(snap.docs.map(normalizeProductDoc));
  } catch (err) {
    throw new Error(formatCatalogError(err, 'Failed to load products from Firestore.'));
  }
};

export const fetchVisibleCategories = async () => {
  ensureCatalogDb();
  try {
    const snap = await getDocs(
      query(collection(db, 'categories'), where('visible', '==', true))
    );
    return snap.docs.map(normalizeCategoryDoc);
  } catch (err) {
    throw new Error(formatCatalogError(err, 'Failed to load categories from Firestore.'));
  }
};

export const fetchVisibleProductById = async (id) => {
  if (!id || typeof id !== 'string') return null;
  ensureCatalogDb();
  try {
    const snap = await getDoc(doc(db, 'products', id.trim()));
    if (!snap.exists()) return null;
    const data = normalizeProductDoc(snap);
    return data.visible === false ? null : data;
  } catch (err) {
    // Hidden products (visible === false) intentionally return permission-denied to public clients
    if (err?.code === 'permission-denied') return null;
    throw new Error(formatCatalogError(err, `Failed to load product "${id}".`));
  }
};

/**
 * Establishes real-time Firestore listeners on visible products, visible categories,
 * and public storeSettings/storefront threshold. Returns an unsubscribe cleanup function.
 */
export const subscribeToLiveCatalog = ({ onUpdate, onError }) => {
  try {
    ensureCatalogDb();
  } catch (err) {
    onError?.(err.message);
    return () => {};
  }

  let latestProducts = null;
  let latestCategories = null;
  let latestStoreSettings = null;
  let unsubscribed = false;

  const initialTimeoutId = setTimeout(() => {
    if (!unsubscribed && (latestProducts === null || latestCategories === null)) {
      onError?.(
        'Timed out connecting to Cloud Firestore. Please check your internet connection and try again.'
      );
    }
  }, 6000);

  const emitIfReady = () => {
    if (unsubscribed || latestProducts === null || latestCategories === null) return;
    clearTimeout(initialTimeoutId);
    const sortedProds = sortProductsList(latestProducts);
    const sortedCats = sortCategoriesList(latestCategories, sortedProds);
    onUpdate?.({
      products: sortedProds,
      categories: sortedCats,
      storeSettings: latestStoreSettings,
    });
  };

  const unsubProducts = onSnapshot(
    query(collection(db, 'products'), where('visible', '==', true)),
    (snap) => {
      if (snap.metadata?.fromCache && snap.empty) return;
      latestProducts = snap.docs.map(normalizeProductDoc);
      emitIfReady();
    },
    (err) => {
      if (!unsubscribed) {
        clearTimeout(initialTimeoutId);
        onError?.(formatCatalogError(err, 'Failed to subscribe to Firestore products.'));
      }
    }
  );

  const unsubCategories = onSnapshot(
    query(collection(db, 'categories'), where('visible', '==', true)),
    (snap) => {
      if (snap.metadata?.fromCache && snap.empty) return;
      latestCategories = snap.docs.map(normalizeCategoryDoc);
      emitIfReady();
    },
    (err) => {
      if (!unsubscribed) {
        clearTimeout(initialTimeoutId);
        onError?.(formatCatalogError(err, 'Failed to subscribe to Firestore categories.'));
      }
    }
  );

  const unsubSettings = onSnapshot(
    doc(db, 'storeSettings', 'storefront'),
    (snap) => {
      latestStoreSettings = snap.exists() ? snap.data() : null;
      emitIfReady();
    },
    () => {
      // Optional delivery threshold doc: fallback only applies to threshold if absent/restricted
      latestStoreSettings = null;
      emitIfReady();
    }
  );

  return () => {
    unsubscribed = true;
    clearTimeout(initialTimeoutId);
    unsubProducts();
    unsubCategories();
    unsubSettings();
  };
};

export const productService = {
  getProducts: fetchVisibleProducts,
  getProductById: fetchVisibleProductById,
  getCategories: fetchVisibleCategories,
  getInspirations: async () => Promise.resolve([...ROOM_INSPIRATIONS]),
};
