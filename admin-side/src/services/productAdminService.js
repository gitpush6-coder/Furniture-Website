import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { toReadableFirestoreError } from '../utils/errorHelpers';
import { validateProductInput } from '../utils/validators';
import { calculateDiscount, toTimestampMs } from '../utils/formatters';

const PRODUCTS_COLLECTION = 'products';

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }
};

const buildSanitizedProductDoc = (raw) => {
  const price = Number(raw.price);
  const originalPriceNum =
    raw.originalPrice !== '' &&
    raw.originalPrice !== null &&
    raw.originalPrice !== undefined
      ? Number(raw.originalPrice)
      : null;

  const computedDiscount =
    originalPriceNum && originalPriceNum > price
      ? calculateDiscount(price, originalPriceNum)
      : Number(raw.discount || 0);

  const colors = Array.isArray(raw.colors)
    ? raw.colors
        .filter((c) => c && c.name && String(c.name).trim())
        .map((c) => ({
          id: (c.id || String(c.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim(),
          name: String(c.name).trim(),
          value: String(c.value || '#244B3C').trim(),
          ...(c.image && String(c.image).trim() ? { image: String(c.image).trim() } : {}),
        }))
    : [];

  const materials = Array.isArray(raw.materials)
    ? raw.materials
        .filter((m) => m && m.name && String(m.name).trim())
        .map((m) => ({
          id: (m.id || String(m.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim(),
          name: String(m.name).trim(),
        }))
    : [];

  const variants = Array.isArray(raw.variants)
    ? raw.variants
        .filter((v) => v && (v.color || v.material))
        .map((v) => {
          const vp = Number(v.price ?? price);
          const vOrig =
            v.originalPrice !== '' &&
            v.originalPrice !== null &&
            v.originalPrice !== undefined
              ? Number(v.originalPrice)
              : null;
          return {
            color: String(v.color || '').trim(),
            material: String(v.material || '').trim(),
            price: vp,
            ...(vOrig ? { originalPrice: vOrig } : {}),
            ...(v.image && String(v.image).trim() ? { image: String(v.image).trim() } : {}),
            inStock: v.inStock !== false,
          };
        })
    : [];

  const galleryImages = Array.isArray(raw.galleryImages)
    ? raw.galleryImages.map((u) => String(u || '').trim()).filter(Boolean)
    : [];

  const payload = {
    id: String(raw.id).trim(),
    name: String(raw.name).trim(),
    sku: String(raw.sku || '').trim(),
    description: String(raw.description).trim(),
    category: String(raw.category).trim(),
    categoryName: String(raw.categoryName || raw.category).trim(),
    price,
    discount: computedDiscount > 0 ? computedDiscount : 0,
    image: String(raw.image).trim(),
    secondaryImage: String(raw.secondaryImage || '').trim(),
    galleryImages,
    material: String(raw.material || '').trim(),
    dimensions: String(raw.dimensions || '').trim(),
    color: String(raw.color || '').trim(),
    colors,
    materials,
    variants,
    badge: String(raw.badge || '').trim(),
    inStock: raw.inStock !== false,
    visible: raw.visible !== false,
    isFeatured: Boolean(raw.isFeatured),
    isNewArrival: Boolean(raw.isNewArrival),
    isBestSeller: Boolean(raw.isBestSeller),
    rating: Number(raw.rating || 0),
    reviewsCount: Number(raw.reviewsCount || 0),
  };

  if (originalPriceNum && originalPriceNum > 0) {
    payload.originalPrice = originalPriceNum;
  }
  if (
    raw.stockQuantity !== '' &&
    raw.stockQuantity !== null &&
    raw.stockQuantity !== undefined
  ) {
    payload.stockQuantity = Number(raw.stockQuantity);
  }
  return payload;
};

export const listProducts = async () => {
  ensureDb();
  try {
    const snap = await getDocs(collection(db, PRODUCTS_COLLECTION));
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    items.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt) || a.id.localeCompare(b.id));
    return items;
  } catch (err) {
    throw toReadableFirestoreError(err, 'products list');
  }
};

export const getProductById = async (productId) => {
  ensureDb();
  if (!productId) return null;
  try {
    const snap = await getDoc(doc(db, PRODUCTS_COLLECTION, productId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (err) {
    throw toReadableFirestoreError(err, `product "${productId}"`);
  }
};

export const createProduct = async (rawData) => {
  ensureDb();
  const validationErrors = validateProductInput(rawData);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0]);
  }

  const productId = String(rawData.id).trim();
  const ref = doc(db, PRODUCTS_COLLECTION, productId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      throw new Error(`Product ID "${productId}" already exists.`);
    }

    const payload = {
      ...buildSanitizedProductDoc(rawData),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return await getProductById(productId);
  } catch (err) {
    if (err.message?.includes('already exists')) throw err;
    throw toReadableFirestoreError(err, `creating product "${productId}"`);
  }
};

export const updateProduct = async (productId, rawData) => {
  ensureDb();
  const merged = { ...rawData, id: productId };
  const validationErrors = validateProductInput(merged);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0]);
  }

  const ref = doc(db, PRODUCTS_COLLECTION, productId);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      throw new Error(`Product "${productId}" was not found.`);
    }
    const existingData = existingSnap.data();
    const payload = {
      ...buildSanitizedProductDoc(merged),
      createdAt: existingData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return await getProductById(productId);
  } catch (err) {
    if (err.message?.includes('not found')) throw err;
    throw toReadableFirestoreError(err, `updating product "${productId}"`);
  }
};

export const checkProductOrderReferences = async (productId) => {
  ensureDb();
  try {
    const [byProductIdSnap, byLegacyIdSnap] = await Promise.all([
      getDocs(query(collectionGroup(db, 'items'), where('productId', '==', productId), limit(1))),
      getDocs(query(collectionGroup(db, 'items'), where('id', '==', productId), limit(1))),
    ]);
    return {
      referenced: !byProductIdSnap.empty || !byLegacyIdSnap.empty,
      verified: true,
    };
  } catch (err) {
    const formatted = toReadableFirestoreError(err, 'order item reference check');
    return {
      referenced: true,
      verified: false,
      reason: formatted.message,
    };
  }
};

export const setProductVisibility = async (productId, visible) => {
  ensureDb();
  try {
    await updateDoc(doc(db, PRODUCTS_COLLECTION, productId), {
      visible: Boolean(visible),
      updatedAt: serverTimestamp(),
    });
    return await getProductById(productId);
  } catch (err) {
    throw toReadableFirestoreError(err, `updating visibility for "${productId}"`);
  }
};

export const quickUpdateProductPricingStock = async (
  productId,
  { price, originalPrice, stockQuantity, inStock }
) => {
  ensureDb();
  const existing = await getProductById(productId);
  if (!existing) {
    throw new Error(`Product "${productId}" was not found.`);
  }
  return await updateProduct(productId, {
    ...existing,
    price,
    originalPrice:
      originalPrice === '' || originalPrice === null || originalPrice === undefined
        ? ''
        : Number(originalPrice),
    stockQuantity:
      stockQuantity === '' || stockQuantity === null || stockQuantity === undefined
        ? ''
        : Number(stockQuantity),
    inStock: Boolean(inStock),
  });
};

export const deleteProductSafely = async (productId) => {
  ensureDb();
  const refCheck = await checkProductOrderReferences(productId);
  if (refCheck.referenced) {
    throw new Error(
      refCheck.verified
        ? 'This product appears in existing customer order history and cannot be permanently deleted. Archive (hide) it instead to keep order snapshots intact.'
        : `Cannot safely confirm zero order references (${refCheck.reason}). Archive (hide) the product instead.`
    );
  }
  try {
    await deleteDoc(doc(db, PRODUCTS_COLLECTION, productId));
    return { deleted: true, id: productId };
  } catch (err) {
    throw toReadableFirestoreError(err, `deleting product "${productId}"`);
  }
};
