import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

const isMissingOrPlaceholder = (value) => {
  if (!value || typeof value !== 'string') return true;
  const trimmed = value.trim();
  return (
    trimmed === '' ||
    trimmed.startsWith('REPLACE_WITH_') ||
    trimmed.startsWith('your_')
  );
};

export const getMissingFirebaseEnvKeys = () =>
  REQUIRED_FIREBASE_ENV_KEYS.filter((key) =>
    isMissingOrPlaceholder(import.meta.env?.[key])
  );

export const isFirebaseConfigured = () => getMissingFirebaseEnvKeys().length === 0;

/**
 * Safely initializes (or retrieves across Vite HMR) Firebase App, Auth, and Firestore
 * for the standalone AP Furniture Admin application (`furniture-website-62d5b`).
 */
export const initializeAdminFirebaseServices = () => {
  const missingKeys = getMissingFirebaseEnvKeys();
  if (missingKeys.length > 0) {
    throw new Error(
      `Firebase configuration error: Missing or unconfigured environment variable(s): ${missingKeys.join(
        ', '
      )}. Please configure admin-side/.env.local.`
    );
  }

  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  return { app, auth, db };
};

let app = null;
let auth = null;
let db = null;
let firebaseConfigError = null;

try {
  const services = initializeAdminFirebaseServices();
  app = services.app;
  auth = services.auth;
  db = services.db;
} catch (err) {
  firebaseConfigError = err.message;
  if (import.meta.env?.DEV) {
    console.warn(`[AP Furniture Admin Firebase Setup] ${err.message}`);
  }
}

export { app, auth, db, firebaseConfigError };
