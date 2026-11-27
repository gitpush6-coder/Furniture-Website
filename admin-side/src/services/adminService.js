import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';

const ADMINS_COLLECTION = 'admins';

const ensureAdminFirestoreReady = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Admin Cloud Firestore service is not configured. Check admin-side/.env.local.'
    );
  }
};

const formatAdminFirestoreError = (error, fallbackMessage) => {
  const code = error?.code || '';
  if (code === 'permission-denied') {
    return {
      code: 'permission-denied',
      message: 'Access denied. You do not have permission to access admin authorization records.',
    };
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return {
      code: 'network-error',
      message: 'Unable to reach Cloud Firestore right now. Please check your connection and try again.',
    };
  }
  return {
    code: code || 'unknown-error',
    message: error?.message || fallbackMessage,
  };
};

/**
 * Validates an admin authorization document against strict security rules:
 * - Document exists
 * - uid matches authenticated uid
 * - active === true
 * - role === 'admin'
 */
export const validateAdminAuthorization = (uid, profile) => {
  if (!uid || !profile) {
    return {
      authorized: false,
      code: 'admin-not-found',
      message: 'This account is not provisioned as an AP Furniture administrator.',
    };
  }

  if (profile.uid !== uid) {
    return {
      authorized: false,
      code: 'uid-mismatch',
      message: 'Admin record UID mismatch. Access denied.',
    };
  }

  if (profile.active !== true) {
    return {
      authorized: false,
      code: 'admin-inactive',
      message: 'This administrator account is currently inactive.',
    };
  }

  if (profile.role !== 'admin') {
    return {
      authorized: false,
      code: 'invalid-role',
      message: 'This account does not have required admin role permissions.',
    };
  }

  return {
    authorized: true,
    profile,
  };
};

/**
 * Reads admins/{uid} from Firestore.
 * Returns null if no document exists. Throws structured error on network/permission failure.
 */
export const getAdminProfile = async (uid) => {
  ensureAdminFirestoreReady();
  if (!uid || typeof uid !== 'string' || !uid.trim()) {
    throw new Error('Authenticated admin UID is required.');
  }

  const adminRef = doc(db, ADMINS_COLLECTION, uid.trim());
  try {
    const snap = await getDoc(adminRef);
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    const formatted = formatAdminFirestoreError(
      err,
      'Unable to verify administrator profile.'
    );
    const wrapped = new Error(formatted.message);
    wrapped.code = formatted.code;
    throw wrapped;
  }
};

/**
 * Verifies admin authorization strictly without treating network failures as valid authorization.
 */
export const verifyAdminAuthorization = async (uid) => {
  if (!uid) {
    return validateAdminAuthorization(uid, null);
  }
  const profile = await getAdminProfile(uid);
  return validateAdminAuthorization(uid, profile);
};

/**
 * Boolean check returning true ONLY when admins/{uid} exists and passes all authorization rules.
 */
export const isAuthorizedAdmin = async (uid) => {
  try {
    const result = await verifyAdminAuthorization(uid);
    return result.authorized === true;
  } catch {
    return false;
  }
};

/**
 * Updates only permitted metadata fields (displayName and updatedAt) for an active admin owner.
 */
export const updateAdminDisplayName = async (uid, displayName) => {
  ensureAdminFirestoreReady();
  if (!uid || typeof uid !== 'string' || !uid.trim()) {
    throw new Error('Authenticated admin UID is required.');
  }

  const trimmedName = typeof displayName === 'string' ? displayName.trim() : '';
  if (!trimmedName) {
    throw new Error('Display name cannot be empty.');
  }
  if (trimmedName.length > 100) {
    throw new Error('Display name must be 100 characters or fewer.');
  }

  const adminRef = doc(db, ADMINS_COLLECTION, uid.trim());
  try {
    await updateDoc(adminRef, {
      displayName: trimmedName,
      updatedAt: serverTimestamp(),
    });
    const updatedSnap = await getDoc(adminRef);
    return updatedSnap.exists()
      ? updatedSnap.data()
      : { uid: uid.trim(), displayName: trimmedName };
  } catch (err) {
    const formatted = formatAdminFirestoreError(
      err,
      'Could not update administrator display name.'
    );
    const wrapped = new Error(formatted.message);
    wrapped.code = formatted.code;
    throw wrapped;
  }
};
