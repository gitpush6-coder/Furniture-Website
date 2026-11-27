import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';

const CUSTOMERS_COLLECTION = 'customers';

const ensureFirestoreReady = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check public-side/.env.local.'
    );
  }
};

const formatFirestoreError = (error, fallbackMessage) => {
  const code = error?.code || '';
  if (code === 'permission-denied') {
    return 'Permission denied while accessing your customer profile. Please verify your session or Firestore Security Rules.';
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return 'Unable to reach Firestore right now. Please check your internet connection and try again.';
  }
  return error?.message || fallbackMessage;
};

/**
 * Safely creates a customer profile document at customers/{uid} if one does not already exist.
 * Stores strictly approved non-sensitive fields: uid, displayName, email, createdAt, updatedAt.
 */
export const createCustomerProfile = async (uid, { displayName, email }) => {
  ensureFirestoreReady();
  if (!uid) {
    throw new Error('Authenticated user UID is required to create a profile.');
  }

  const trimmedName = (displayName || '').trim() || 'AP Furniture Customer';
  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) {
    throw new Error('Customer email address is required to create a profile.');
  }

  const customerRef = doc(db, CUSTOMERS_COLLECTION, uid);

  try {
    const existingSnap = await getDoc(customerRef);
    if (existingSnap.exists()) {
      return {
        created: false,
        profile: existingSnap.data(),
      };
    }

    const payload = {
      uid,
      displayName: trimmedName,
      email: trimmedEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(customerRef, payload);

    const createdSnap = await getDoc(customerRef);
    return {
      created: true,
      profile: createdSnap.exists() ? createdSnap.data() : { ...payload, createdAt: null, updatedAt: null },
    };
  } catch (error) {
    throw new Error(
      formatFirestoreError(error, 'Could not create your customer profile.')
    );
  }
};

/**
 * Retrieves the customer profile document from customers/{uid}.
 * Returns null if the document does not exist.
 */
export const getCustomerProfile = async (uid) => {
  ensureFirestoreReady();
  if (!uid) return null;

  const customerRef = doc(db, CUSTOMERS_COLLECTION, uid);

  try {
    const snapshot = await getDoc(customerRef);
    return snapshot.exists() ? snapshot.data() : null;
  } catch (error) {
    throw new Error(
      formatFirestoreError(error, 'Could not retrieve your customer profile.')
    );
  }
};

/**
 * Updates only permitted fields (displayName and updatedAt) on customers/{uid}.
 */
export const updateCustomerProfile = async (uid, { displayName }) => {
  ensureFirestoreReady();
  if (!uid) {
    throw new Error('Authenticated user UID is required to update profile.');
  }

  const trimmedName = (displayName || '').trim();
  if (!trimmedName) {
    throw new Error('Display name cannot be empty.');
  }

  const customerRef = doc(db, CUSTOMERS_COLLECTION, uid);

  try {
    await updateDoc(customerRef, {
      displayName: trimmedName,
      updatedAt: serverTimestamp(),
    });

    const updatedSnap = await getDoc(customerRef);
    return updatedSnap.exists()
      ? updatedSnap.data()
      : { uid, displayName: trimmedName };
  } catch (error) {
    throw new Error(
      formatFirestoreError(error, 'Could not update your customer profile.')
    );
  }
};
