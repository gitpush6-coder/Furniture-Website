import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { toReadableFirestoreError } from '../utils/errorHelpers';

const STORE_SETTINGS_COLLECTION = 'storeSettings';
const STOREFRONT_DOC_ID = 'storefront';

/**
 * Only verified project defaults are initialized automatically.
 * Never insert unverified phone numbers, emails, or physical addresses.
 */
export const DEFAULT_STORE_SETTINGS = {
  storeName: 'AP Furniture',
  freeDeliveryThreshold: 9999,
};

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }
};

export const getStoreSettings = async () => {
  ensureDb();
  try {
    const ref = doc(db, STORE_SETTINGS_COLLECTION, STOREFRONT_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return {
        existsInFirestore: false,
        ...DEFAULT_STORE_SETTINGS,
        conciergePhone: '',
        conciergeEmail: '',
      };
    }
    const data = snap.data();
    return {
      existsInFirestore: true,
      ...DEFAULT_STORE_SETTINGS,
      ...data,
      conciergePhone: data.conciergePhone || '',
      conciergeEmail: data.conciergeEmail || '',
    };
  } catch (err) {
    throw toReadableFirestoreError(err, 'storeSettings read');
  }
};

export const saveStoreSettings = async (input) => {
  ensureDb();
  const storeName = String(input?.storeName || '').trim() || 'AP Furniture';
  const conciergePhone = String(input?.conciergePhone || '').trim();
  const conciergeEmail = String(input?.conciergeEmail || '').trim();
  const freeDeliveryThreshold = Number(input?.freeDeliveryThreshold);

  if (storeName.length > 120) {
    throw new Error('Store name must be 120 characters or fewer.');
  }
  if (conciergePhone && conciergePhone.length > 40) {
    throw new Error('Concierge phone must be 40 characters or fewer.');
  }
  if (conciergeEmail && !/^[^ @]+@[^ @]+[.][^ @]+$/.test(conciergeEmail)) {
    throw new Error('Enter a valid concierge email address.');
  }
  if (
    !Number.isInteger(freeDeliveryThreshold) ||
    freeDeliveryThreshold < 0 ||
    freeDeliveryThreshold > 1000000
  ) {
    throw new Error(
      'Free delivery threshold must be a whole number between ₹0 and ₹10,00,000.'
    );
  }

  try {
    const ref = doc(db, STORE_SETTINGS_COLLECTION, STOREFRONT_DOC_ID);
    const existingSnap = await getDoc(ref);
    const payload = {
      storeName,
      freeDeliveryThreshold,
      ...(conciergePhone ? { conciergePhone } : {}),
      ...(conciergeEmail ? { conciergeEmail } : {}),
      createdAt:
        existingSnap.exists() && existingSnap.data()?.createdAt
          ? existingSnap.data().createdAt
          : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const saved = await getDoc(ref);
    return {
      existsInFirestore: true,
      ...(saved.exists() ? saved.data() : payload),
    };
  } catch (err) {
    throw toReadableFirestoreError(err, 'storeSettings save');
  }
};
