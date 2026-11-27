import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, firebaseConfigError } from '../config/firebase';
import {
  createCustomerProfile,
  getCustomerProfile,
  updateCustomerProfile,
} from '../services/customerService';

const AuthContext = createContext();

/**
 * Formats Firebase Auth error codes into friendly customer-facing messages.
 */
const formatAuthError = (error) => {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact AP Furniture concierge support.';
    default:
      return error?.message && !error.message.includes('Firebase:')
        ? error.message
        : 'Unable to complete authentication right now. Please try again.';
  }
};

const toSafeUser = (firebaseUser, overrideDisplayName) => {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName:
      overrideDisplayName !== undefined
        ? overrideDisplayName
        : firebaseUser.displayName || '',
    emailVerified: Boolean(firebaseUser.emailVerified),
  };
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const isRegisteringRef = useRef(false);

  const loadOrCreateProfileForUser = async (safeUser) => {
    if (!safeUser?.uid) {
      setCustomerProfile(null);
      setProfileError(null);
      return null;
    }

    setProfileLoading(true);
    setProfileError(null);

    try {
      const existingProfile = await getCustomerProfile(safeUser.uid);
      if (existingProfile) {
        setCustomerProfile(existingProfile);
        return existingProfile;
      }

      // Safely create missing Firestore profile for existing Firebase Auth accounts
      const result = await createCustomerProfile(safeUser.uid, {
        displayName: safeUser.displayName || 'AP Furniture Customer',
        email: safeUser.email,
      });
      setCustomerProfile(result.profile);
      return result.profile;
    } catch (err) {
      setCustomerProfile(null);
      setProfileError(
        err?.message || 'Unable to sync your customer profile with Cloud Firestore.'
      );
      return null;
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) {
          setCurrentUser(null);
          setCustomerProfile(null);
          setProfileError(null);
          setProfileLoading(false);
          setLoading(false);
          return;
        }

        const safeUser = toSafeUser(user);
        setCurrentUser(safeUser);
        setLoading(false);

        if (!isRegisteringRef.current) {
          await loadOrCreateProfileForUser(safeUser);
        }
      },
      () => {
        setCurrentUser(null);
        setCustomerProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const ensureAuthReady = () => {
    if (!auth) {
      throw new Error(
        firebaseConfigError ||
          'Authentication service is not configured. Check public-side/.env.local.'
      );
    }
  };

  const register = async (fullName, email, password) => {
    ensureAuthReady();
    const trimmedName = (fullName || '').trim();
    const trimmedEmail = (email || '').trim();

    isRegisteringRef.current = true;
    let credential;

    try {
      credential = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );

      if (trimmedName) {
        await updateProfile(credential.user, { displayName: trimmedName });
      }
    } catch (error) {
      isRegisteringRef.current = false;
      throw new Error(formatAuthError(error));
    }

    const updatedUser = toSafeUser(credential.user, trimmedName);
    setCurrentUser(updatedUser);

    // Step 2: Create matching Firestore customer profile without masking Auth success
    setProfileLoading(true);
    setProfileError(null);

    try {
      const result = await createCustomerProfile(credential.user.uid, {
        displayName: trimmedName,
        email: credential.user.email || trimmedEmail,
      });
      setCustomerProfile(result.profile);
      return {
        user: updatedUser,
        profileCreated: true,
        profileError: null,
      };
    } catch (profileErr) {
      const errMsg =
        profileErr?.message ||
        'Account created, but your customer profile could not be saved right now.';
      setCustomerProfile(null);
      setProfileError(errMsg);
      return {
        user: updatedUser,
        profileCreated: false,
        profileError: errMsg,
      };
    } finally {
      setProfileLoading(false);
      isRegisteringRef.current = false;
    }
  };

  const login = async (email, password) => {
    ensureAuthReady();
    const trimmedEmail = (email || '').trim();

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );
      const userSnapshot = toSafeUser(credential.user);
      setCurrentUser(userSnapshot);
      return userSnapshot;
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const logout = async () => {
    ensureAuthReady();
    try {
      await signOut(auth);
      setCurrentUser(null);
      setCustomerProfile(null);
      setProfileError(null);
    } catch (error) {
      throw new Error(formatAuthError(error));
    }
  };

  const resetPassword = async (email) => {
    ensureAuthReady();
    const trimmedEmail = (email || '').trim();

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      return { success: true };
    } catch (error) {
      // Do not reveal whether an email exists; surface only syntax or network/rate errors
      if (
        error?.code === 'auth/user-not-found' ||
        error?.code === 'auth/invalid-credential'
      ) {
        return { success: true };
      }
      throw new Error(formatAuthError(error));
    }
  };

  const retryProfileSetup = async () => {
    ensureAuthReady();
    if (!auth.currentUser) {
      throw new Error('Please sign in to complete your customer profile setup.');
    }

    setProfileLoading(true);
    setProfileError(null);

    try {
      const result = await createCustomerProfile(auth.currentUser.uid, {
        displayName:
          currentUser?.displayName ||
          auth.currentUser.displayName ||
          'AP Furniture Customer',
        email: currentUser?.email || auth.currentUser.email,
      });
      setCustomerProfile(result.profile);
      return result.profile;
    } catch (err) {
      const msg = err?.message || 'Unable to save customer profile.';
      setProfileError(msg);
      throw new Error(msg);
    } finally {
      setProfileLoading(false);
    }
  };

  const updateCustomerDisplayName = async (newDisplayName) => {
    ensureAuthReady();
    if (!auth.currentUser) {
      throw new Error('Please sign in to update your profile.');
    }

    const trimmedName = (newDisplayName || '').trim();
    if (!trimmedName) {
      throw new Error('Display name is required.');
    }
    if (trimmedName.length > 100) {
      throw new Error('Display name must be 100 characters or fewer.');
    }

    const previousDisplayName =
      customerProfile?.displayName ||
      currentUser?.displayName ||
      auth.currentUser.displayName ||
      '';

    // Update Firestore first so rule/network rejection prevents Auth/Firestore divergence
    let syncedProfile;
    if (customerProfile) {
      syncedProfile = await updateCustomerProfile(auth.currentUser.uid, {
        displayName: trimmedName,
      });
    } else {
      const created = await createCustomerProfile(auth.currentUser.uid, {
        displayName: trimmedName,
        email: auth.currentUser.email,
      });
      syncedProfile = created.profile;
    }

    try {
      await updateProfile(auth.currentUser, { displayName: trimmedName });
    } catch (authErr) {
      // Roll back Firestore displayName to maintain consistency if Auth update fails
      if (previousDisplayName) {
        try {
          await updateCustomerProfile(auth.currentUser.uid, {
            displayName: previousDisplayName,
          });
        } catch {
          // Ignore rollback failure; primary error will be reported
        }
      }
      throw new Error(formatAuthError(authErr));
    }

    const updatedUser = toSafeUser(auth.currentUser, trimmedName);
    setCurrentUser(updatedUser);
    setCustomerProfile(syncedProfile);
    setProfileError(null);
    return syncedProfile;
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        customerProfile,
        loading,
        profileLoading,
        profileError,
        isAuthenticated: Boolean(currentUser),
        register,
        login,
        logout,
        resetPassword,
        retryProfileSetup,
        updateCustomerDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
