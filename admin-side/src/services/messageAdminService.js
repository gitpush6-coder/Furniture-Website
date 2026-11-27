import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, firebaseConfigError } from '../config/firebase';
import { toReadableFirestoreError } from '../utils/errorHelpers';
import { toTimestampMs } from '../utils/formatters';
import {
  validateInternalMessageNote,
  validateMessageStatusUpdate,
} from '../utils/validators';

const MESSAGES_COLLECTION = 'messages';

const ensureDb = () => {
  if (!db) {
    throw new Error(
      firebaseConfigError ||
        'Cloud Firestore is not configured. Check admin-side/.env.local.'
    );
  }
};

const normalizeMessageRecord = (docSnap) => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    messageId: data.messageId || docSnap.id,
    name: data.name || '',
    email: data.email || '',
    phone: data.phone || '',
    subject: data.subject || '',
    studio: data.studio || '',
    message: data.message || '',
    status: data.status || 'New',
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
    readAt: data.readAt || null,
    respondedAt: data.respondedAt || null,
    closedAt: data.closedAt || null,
  };
};

export const listMessages = async () => {
  ensureDb();
  try {
    const snap = await getDocs(
      query(collection(db, MESSAGES_COLLECTION), orderBy('createdAt', 'desc'))
    );
    const items = snap.docs.map(normalizeMessageRecord);
    items.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
    return items;
  } catch (err) {
    throw toReadableFirestoreError(err, 'listing customer messages');
  }
};

export const getMessageById = async (messageId) => {
  ensureDb();
  if (!messageId) throw new Error('Message ID is required.');
  try {
    const snap = await getDoc(doc(db, MESSAGES_COLLECTION, messageId));
    return snap.exists() ? normalizeMessageRecord(snap) : null;
  } catch (err) {
    throw toReadableFirestoreError(err, `loading message "${messageId}"`);
  }
};

export const markMessageAsRead = async (messageId) => {
  ensureDb();
  if (!messageId) throw new Error('Message ID is required.');
  const ref = doc(db, MESSAGES_COLLECTION, messageId);
  try {
    const currentSnap = await getDoc(ref);
    if (!currentSnap.exists()) {
      throw new Error(`Message "${messageId}" was not found.`);
    }
    const current = normalizeMessageRecord(currentSnap);
    if (current.readAt) return current;

    await updateDoc(ref, {
      readAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return await getMessageById(messageId);
  } catch (err) {
    if (err.message?.includes('not found')) throw err;
    throw toReadableFirestoreError(err, `marking message "${messageId}" as read`);
  }
};

export const updateMessageStatus = async (messageId, nextStatus) => {
  ensureDb();
  if (!messageId) throw new Error('Message ID is required.');
  const ref = doc(db, MESSAGES_COLLECTION, messageId);

  try {
    const currentSnap = await getDoc(ref);
    if (!currentSnap.exists()) {
      throw new Error(`Message "${messageId}" was not found.`);
    }

    const current = normalizeMessageRecord(currentSnap);
    const validationErr = validateMessageStatusUpdate(current.status, nextStatus);
    if (validationErr) {
      throw new Error(validationErr);
    }

    const updatePayload = {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    };

    if (!current.readAt) {
      updatePayload.readAt = serverTimestamp();
    }
    if (nextStatus === 'Responded' && current.status !== 'Responded') {
      updatePayload.respondedAt = serverTimestamp();
    }
    if (nextStatus === 'Closed' && current.status !== 'Closed') {
      updatePayload.closedAt = serverTimestamp();
    }

    await updateDoc(ref, updatePayload);
    return await getMessageById(messageId);
  } catch (err) {
    if (
      err.message?.includes('Invalid status') ||
      err.message?.includes('Unsupported') ||
      err.message?.includes('not found')
    ) {
      throw err;
    }
    throw toReadableFirestoreError(err, `updating status for message "${messageId}"`);
  }
};

export const listMessageNotes = async (messageId) => {
  ensureDb();
  if (!messageId) throw new Error('Message ID is required.');
  try {
    const snap = await getDocs(
      query(
        collection(db, MESSAGES_COLLECTION, messageId, 'notes'),
        orderBy('createdAt', 'desc')
      )
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));
  } catch (err) {
    throw toReadableFirestoreError(err, `loading internal notes for "${messageId}"`);
  }
};

export const addMessageNote = async (
  messageId,
  { noteText, authorUid, authorName, authorEmail }
) => {
  ensureDb();
  if (!messageId) throw new Error('Message ID is required.');
  const validationErr = validateInternalMessageNote(noteText);
  if (validationErr) throw new Error(validationErr);
  if (!authorUid) throw new Error('Authenticated administrator UID is required.');

  const noteId = `note-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const ref = doc(db, MESSAGES_COLLECTION, messageId, 'notes', noteId);
  try {
    await setDoc(ref, {
      noteId,
      note: String(noteText).trim(),
      authorUid,
      authorName: String(authorName || 'Administrator').trim().slice(0, 120),
      authorEmail: String(authorEmail || '').trim().slice(0, 160),
      createdAt: serverTimestamp(),
    });
    const saved = await getDoc(ref);
    return saved.exists() ? { id: saved.id, ...saved.data() } : null;
  } catch (err) {
    throw toReadableFirestoreError(err, `saving internal note for "${messageId}"`);
  }
};
