import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { toReadableFirestoreError } from '../utils/errorHelpers';
import { validateCategoryInput } from '../utils/validators';
import { slugifyId } from '../utils/formatters';

const CATEGORIES_COLLECTION = 'categories';
const PRODUCTS_COLLECTION = 'products';

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }
};

export const listCategoriesWithCounts = async () => {
  ensureDb();
  try {
    const [catSnap, prodSnap] = await Promise.all([
      getDocs(collection(db, CATEGORIES_COLLECTION)),
      getDocs(collection(db, PRODUCTS_COLLECTION)),
    ]);

    const productCounts = {};
    prodSnap.docs.forEach((d) => {
      const catId = d.data()?.category;
      if (catId) {
        productCounts[catId] = (productCounts[catId] || 0) + 1;
      }
    });

    const categories = catSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        productCount: productCounts[d.id] || 0,
      };
    });

    categories.sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
    return categories;
  } catch (err) {
    throw toReadableFirestoreError(err, 'categories and product counts');
  }
};

export const createCategory = async (rawData) => {
  ensureDb();
  const validationErrors = validateCategoryInput(rawData);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0]);
  }

  const categoryId = slugifyId(rawData.id);
  const nameNormalized = String(rawData.name).trim().toLowerCase();

  try {
    const existingRef = doc(db, CATEGORIES_COLLECTION, categoryId);
    const existingSnap = await getDoc(existingRef);
    if (existingSnap.exists()) {
      throw new Error(`Category slug "${categoryId}" already exists.`);
    }

    const allCats = await getDocs(collection(db, CATEGORIES_COLLECTION));
    const nameCollision = allCats.docs.find(
      (d) => String(d.data()?.name || '').trim().toLowerCase() === nameNormalized
    );
    if (nameCollision) {
      throw new Error(`A category named "${rawData.name.trim()}" already exists.`);
    }

    const payload = {
      id: categoryId,
      name: String(rawData.name).trim(),
      tagline: String(rawData.tagline || '').trim(),
      description: String(rawData.description).trim(),
      image: String(rawData.image).trim(),
      featured: rawData.featured !== false,
      visible: rawData.visible !== false,
      itemCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(existingRef, payload);
    const saved = await getDoc(existingRef);
    return { id: saved.id, ...saved.data(), productCount: 0 };
  } catch (err) {
    if (err.message?.includes('already exists')) throw err;
    throw toReadableFirestoreError(err, `creating category "${categoryId}"`);
  }
};

export const updateCategory = async (categoryId, rawData) => {
  ensureDb();
  const merged = { ...rawData, id: categoryId };
  const validationErrors = validateCategoryInput(merged);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0]);
  }

  const ref = doc(db, CATEGORIES_COLLECTION, categoryId);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      throw new Error(`Category "${categoryId}" not found.`);
    }
    const existingData = existingSnap.data();

    const payload = {
      id: categoryId,
      name: String(rawData.name).trim(),
      tagline: String(rawData.tagline || '').trim(),
      description: String(rawData.description).trim(),
      image: String(rawData.image).trim(),
      featured: Boolean(rawData.featured),
      visible: rawData.visible !== false,
      itemCount: Number(existingData.itemCount || 0),
      createdAt: existingData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    const saved = await getDoc(ref);
    return { id: saved.id, ...saved.data() };
  } catch (err) {
    if (err.message?.includes('not found')) throw err;
    throw toReadableFirestoreError(err, `updating category "${categoryId}"`);
  }
};

export const setCategoryVisibility = async (categoryId, visible) => {
  ensureDb();
  try {
    await updateDoc(doc(db, CATEGORIES_COLLECTION, categoryId), {
      visible: Boolean(visible),
      updatedAt: serverTimestamp(),
    });
    const saved = await getDoc(doc(db, CATEGORIES_COLLECTION, categoryId));
    return saved.exists() ? { id: saved.id, ...saved.data() } : null;
  } catch (err) {
    throw toReadableFirestoreError(err, `updating visibility for category "${categoryId}"`);
  }
};

export const deleteCategorySafely = async (categoryId) => {
  ensureDb();
  try {
    const countSnap = await getCountFromServer(
      query(collection(db, PRODUCTS_COLLECTION), where('category', '==', categoryId))
    );
    const linkedCount = countSnap.data().count;
    if (linkedCount > 0) {
      throw new Error(
        `Cannot delete "${categoryId}" because ${linkedCount} product(s) still belong to this category. Reassign or remove them first, or hide visibility instead.`
      );
    }

    await deleteDoc(doc(db, CATEGORIES_COLLECTION, categoryId));
    return { deleted: true, id: categoryId };
  } catch (err) {
    if (err.message?.includes('Cannot delete')) throw err;
    throw toReadableFirestoreError(err, `deleting category "${categoryId}"`);
  }
};
