import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, firebaseConfigError } from '../config/firebase';

const MESSAGES_COLLECTION = 'messages';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured right now. Please try again later.'
    );
  }
};

const toIsoTimestamp = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value?.toDate === 'function') return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.seconds === 'number') return new Date(value.seconds * 1000).toISOString();
  return null;
};

const normalizeCustomerMessage = (docSnap) => {
  const data = docSnap.data();
  const createdAt = toIsoTimestamp(data.createdAt) || new Date().toISOString();
  const updatedAt = toIsoTimestamp(data.updatedAt) || createdAt;
  return {
    messageId: data.messageId || docSnap.id,
    customerUid: data.customerUid || '',
    name: data.name || '',
    email: data.email || '',
    phone: data.phone || '',
    subject: data.subject || '',
    studio: data.studio || '',
    message: data.message || '',
    status: data.status || 'New',
    createdAt,
    updatedAt,
    readAt: toIsoTimestamp(data.readAt),
    respondedAt: toIsoTimestamp(data.respondedAt),
    closedAt: toIsoTimestamp(data.closedAt),
  };
};

export const generateMessageId = () => {
  const ts = Date.now().toString();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `AP-MSG-${ts}-${suffix}`;
};

export const validateContactMessageInput = (input) => {
  const errors = {};
  const name = String(input?.name || '').trim();
  const email = String(input?.email || '').trim();
  const phone = String(input?.phone || '').trim();
  const subject = String(input?.subject || '').trim();
  const message = String(input?.message || '').trim();
  const studio = String(input?.studio || '').trim();

  if (!name || name.length > 120) {
    errors.name = 'Please enter your name (max 120 characters).';
  }

  if (!email || email.length < 5 || email.length > 160 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid phone number (7–20 digits/characters).';
  }

  if (!subject || subject.length > 160) {
    errors.subject = 'Please enter a brief subject for your inquiry (max 160 characters).';
  }

  if (!message || message.length > 3000) {
    errors.message = 'Please enter your message (max 3,000 characters).';
  }

  if (studio.length > 120) {
    errors.studio = 'Selected studio exceeds allowed length.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name,
      email,
      phone,
      subject,
      studio,
      message,
    },
  };
};

const formatMessageFirestoreError = (err, fallbackMessage) => {
  const code = err?.code || '';
  if (code === 'permission-denied') {
    return {
      code: 'permission-denied',
      message:
        'Permission denied while accessing Cloud Firestore messages. Please verify your account session or published Firestore security rules.',
    };
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return {
      code: 'network-error',
      message:
        'Network unavailable while accessing Cloud Firestore. Please check your connection and try again.',
    };
  }
  return {
    code: code || 'unknown-error',
    message: err?.message || fallbackMessage,
  };
};

/**
 * Submits a customer or guest contact inquiry into top-level Firestore collection `messages/{messageId}`.
 * Uses a deterministic client messageId so rapid retries cannot create duplicate documents.
 * For signed-in customers, derives `customerUid` strictly from `auth.currentUser.uid`.
 */
export const submitContactMessage = async (input, explicitMessageId = null) => {
  ensureDb();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'You appear to be offline. Please check your internet connection and try again.'
    );
  }

  const check = validateContactMessageInput(input);
  if (!check.valid) {
    const firstMsg = Object.values(check.errors)[0] || 'Please check the required fields.';
    const valErr = new Error(firstMsg);
    valErr.fieldErrors = check.errors;
    throw valErr;
  }

  const messageId =
    explicitMessageId && /^[A-Za-z0-9_-]{4,100}$/.test(explicitMessageId)
      ? explicitMessageId
      : generateMessageId();

  const authenticatedUid = auth?.currentUser?.uid || null;

  const payload = {
    messageId,
    ...(authenticatedUid ? { customerUid: authenticatedUid } : {}),
    name: check.sanitized.name,
    email: check.sanitized.email,
    ...(check.sanitized.phone ? { phone: check.sanitized.phone } : {}),
    subject: check.sanitized.subject,
    ...(check.sanitized.studio ? { studio: check.sanitized.studio } : {}),
    message: check.sanitized.message,
    status: 'New',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, MESSAGES_COLLECTION, messageId), payload);
    return {
      messageId,
      ...payload,
    };
  } catch (err) {
    const formatted = formatMessageFirestoreError(
      err,
      'Unable to send your message right now. Please try again.'
    );
    throw new Error(formatted.message);
  }
};

const ensureAuthenticatedCustomer = (customerUid) => {
  ensureDb();
  const activeUid = auth?.currentUser?.uid;
  if (!activeUid) {
    const authErr = new Error('Please sign in to view your submitted messages.');
    authErr.code = 'auth-required';
    throw authErr;
  }
  if (customerUid && customerUid !== activeUid) {
    const mismatchErr = new Error('Authenticated user mismatch. Access denied.');
    mismatchErr.code = 'permission-denied';
    throw mismatchErr;
  }
  return activeUid;
};

/**
 * Retrieves all messages submitted by the currently signed-in customer, sorted newest first.
 * Never returns private admin notes (`messages/{id}/notes`).
 */
export const getCustomerMessages = async (customerUid) => {
  const activeUid = ensureAuthenticatedCustomer(customerUid);
  const messagesRef = collection(db, MESSAGES_COLLECTION);
  const q = query(
    messagesRef,
    where('customerUid', '==', activeUid),
    orderBy('createdAt', 'desc')
  );

  try {
    const snap = await getDocs(q);
    return snap.docs
      .map(normalizeCustomerMessage)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    if (err?.code === 'failed-precondition') {
      try {
        const fallbackSnap = await getDocs(
          query(messagesRef, where('customerUid', '==', activeUid))
        );
        return fallbackSnap.docs
          .map(normalizeCustomerMessage)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      } catch (fallbackErr) {
        const formatted = formatMessageFirestoreError(
          fallbackErr,
          'Unable to load your messages from Cloud Firestore.'
        );
        const wrapped = new Error(formatted.message);
        wrapped.code = formatted.code;
        throw wrapped;
      }
    }
    const formatted = formatMessageFirestoreError(
      err,
      'Unable to load your messages from Cloud Firestore.'
    );
    const wrapped = new Error(formatted.message);
    wrapped.code = formatted.code;
    throw wrapped;
  }
};

/**
 * Retrieves a single customer message document owned by the signed-in user.
 * Never reads or returns `messages/{messageId}/notes`.
 */
export const getCustomerMessageById = async (customerUid, messageId) => {
  if (!messageId) return null;
  const activeUid = ensureAuthenticatedCustomer(customerUid);

  try {
    const snap = await getDoc(doc(db, MESSAGES_COLLECTION, messageId));
    if (!snap.exists()) return null;
    const normalized = normalizeCustomerMessage(snap);
    if (normalized.customerUid !== activeUid) {
      const denied = new Error('You do not have permission to view this message.');
      denied.code = 'permission-denied';
      throw denied;
    }
    return normalized;
  } catch (err) {
    if (err?.code === 'permission-denied' && err?.message?.includes('do not have permission')) {
      throw err;
    }
    const formatted = formatMessageFirestoreError(
      err,
      'Unable to retrieve this message from Cloud Firestore.'
    );
    const wrapped = new Error(formatted.message);
    wrapped.code = formatted.code;
    throw wrapped;
  }
};
