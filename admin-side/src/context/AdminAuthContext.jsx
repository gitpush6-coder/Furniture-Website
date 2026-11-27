import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, firebaseConfigError } from '../config/firebase';
import { verifyAdminAuthorization, updateAdminDisplayName } from '../services/adminService';

const AdminAuthContext = createContext();

const formatAdminAuthError = (error) => {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid administrator email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful sign-in attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
    case 'network-error':
      return 'Unable to reach Firebase right now. Please check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This administrator authentication account has been disabled.';
    default:
      return error?.message && !error.message.includes('Firebase:')
        ? error.message
        : 'Unable to verify administrator credentials. Please try again.';
  }
};

const toSafeAdminUser = (firebaseUser) => {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName: firebaseUser.displayName || '',
  };
};

export const AdminAuthProvider = ({ children }) => {
  const [adminUser, setAdminUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const authSeqRef = useRef(0);
  const isLoggingInRef = useRef(false);

  const ensureAdminAuthReady = () => {
    if (!auth) {
      throw new Error(
        firebaseConfigError ||
          'Admin authentication service is not configured. Check admin-side/.env.local.'
      );
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        if (isLoggingInRef.current) return;

        const seq = ++authSeqRef.current;

        if (!firebaseUser) {
          setAdminUser(null);
          setAdminProfile(null);
          setLoading(false);
          return;
        }

        setLoading(true);
        try {
          const check = await verifyAdminAuthorization(firebaseUser.uid);
          if (seq !== authSeqRef.current) return;

          if (!check.authorized) {
            setAuthError(check.message);
            setAdminUser(null);
            setAdminProfile(null);
            await signOut(auth).catch(() => {});
            return;
          }

          setAdminUser(toSafeAdminUser(firebaseUser));
          setAdminProfile(check.profile);
          setAuthError(null);
        } catch (err) {
          if (seq !== authSeqRef.current) return;
          // Fail closed on network/permission failure
          setAdminUser(null);
          setAdminProfile(null);
          setAuthError(formatAdminAuthError(err));
          await signOut(auth).catch(() => {});
        } finally {
          if (seq === authSeqRef.current) {
            setLoading(false);
          }
        }
      },
      (err) => {
        setAdminUser(null);
        setAdminProfile(null);
        setAuthError(formatAdminAuthError(err));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const adminLogin = async (email, password) => {
    ensureAdminAuthReady();
    const trimmedEmail = (email || '').trim();
    const seq = ++authSeqRef.current;
    isLoggingInRef.current = true;
    setAuthError(null);

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );
      const check = await verifyAdminAuthorization(credential.user.uid);

      if (!check.authorized) {
        await signOut(auth).catch(() => {});
        throw new Error(check.message);
      }

      if (seq === authSeqRef.current) {
        setAdminUser(toSafeAdminUser(credential.user));
        setAdminProfile(check.profile);
        setLoading(false);
      }

      return check.profile;
    } catch (err) {
      await signOut(auth).catch(() => {});
      if (seq === authSeqRef.current) {
        setAdminUser(null);
        setAdminProfile(null);
        setLoading(false);
      }
      const msg = formatAdminAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      isLoggingInRef.current = false;
    }
  };

  const adminLogout = async () => {
    ensureAdminAuthReady();
    authSeqRef.current++;
    await signOut(auth);
    setAdminUser(null);
    setAdminProfile(null);
    setAuthError(null);
  };

  const updateDisplayName = async (newDisplayName) => {
    ensureAdminAuthReady();
    if (!auth.currentUser || !adminProfile) {
      throw new Error('Administrator session required.');
    }
    const updated = await updateAdminDisplayName(
      auth.currentUser.uid,
      newDisplayName
    );
    setAdminProfile(updated);
    return updated;
  };

  const isAdminAuthenticated = Boolean(
    adminUser?.uid &&
      adminProfile &&
      adminProfile.uid === adminUser.uid &&
      adminProfile.active === true &&
      adminProfile.role === 'admin'
  );

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        adminProfile,
        isAdminAuthenticated,
        loading,
        authError,
        setAuthError,
        adminLogin,
        adminLogout,
        updateDisplayName,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return ctx;
};
