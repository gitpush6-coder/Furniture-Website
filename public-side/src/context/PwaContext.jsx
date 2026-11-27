import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { useLocation } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import { useToast } from './ToastContext';

const PwaContext = createContext(null);

const INSTALL_DISMISS_STORAGE_KEY = 'ap_furniture_pwa_install_dismissed_until';
const INSTALL_CAPABLE_SESSION_KEY = 'ap_furniture_pwa_install_capable';
const INSTALL_CANCELLED_SESSION_KEY = 'ap_furniture_pwa_install_cancelled';
const INSTALL_DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

let hasRegisteredServiceWorker = false;

const detectStandaloneMode = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.navigator?.standalone === true
  );
};

const detectIosSafari = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;
  const isIosDevice =
    /iphone|ipad|ipod/i.test(ua) ||
    (platform === 'MacIntel' && maxTouchPoints > 1);
  if (!isIosDevice) return false;
  const isSafariEngine = /safari/i.test(ua);
  const isOtherIosBrowser = /crios|fxios|edgios|opios/i.test(ua);
  return isSafariEngine && !isOtherIosBrowser;
};

const readInstallDismissed = () => {
  try {
    const raw = localStorage.getItem(INSTALL_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until) || until <= Date.now()) {
      localStorage.removeItem(INSTALL_DISMISS_STORAGE_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

const readSessionFlag = (key) => {
  try {
    return sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

const writeSessionFlag = (key, value) => {
  try {
    if (value) sessionStorage.setItem(key, '1');
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore session storage errors safely
  }
};

export const PwaProvider = ({ children }) => {
  const { pathname, state } = useLocation();
  const { addToast } = useToast();

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [isStandalone, setIsStandalone] = useState(() => detectStandaloneMode());
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [hasSeenInstallPrompt, setHasSeenInstallPrompt] = useState(() =>
    readSessionFlag(INSTALL_CAPABLE_SESSION_KEY)
  );
  const [wasInstallCancelled, setWasInstallCancelled] = useState(() =>
    readSessionFlag(INSTALL_CANCELLED_SESSION_KEY)
  );
  const [installCooldownHelpOpen, setInstallCooldownHelpOpen] = useState(false);
  const [isInstallDismissed, setIsInstallDismissed] = useState(() =>
    readInstallDismissed()
  );
  const [needRefresh, setNeedRefresh] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [activeOperations, setActiveOperations] = useState({});

  const updateSwFnRef = useRef(null);
  const isUpdatingRef = useRef(false);
  const wasOfflineRef = useRef(!isOnline);

  const isIosSafari = useMemo(() => detectIosSafari(), []);

  // Register single service worker instance via vite-plugin-pwa virtual module
  useEffect(() => {
    if (hasRegisteredServiceWorker) return undefined;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return undefined;
    }

    hasRegisteredServiceWorker = true;
    let periodicInterval = null;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
        setUpdateDismissed(false);
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          periodicInterval = window.setInterval(() => {
            if (navigator.onLine !== false) {
              registration.update().catch(() => {});
            }
          }, 60 * 60 * 1000);
        }
      },
      onRegisterError(err) {
        if (import.meta.env?.DEV) {
          console.warn('Service worker registration error:', err);
        }
      },
    });

    updateSwFnRef.current = updateSW;

    return () => {
      if (periodicInterval) window.clearInterval(periodicInterval);
    };
  }, []);

  // Network online/offline listeners with graceful recovery notice
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        addToast({
          title: 'Back Online',
          message: 'Internet connection restored. Live catalogue and account sync are active.',
          type: 'success',
        });
      }
    };

    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [addToast]);

  // Install prompt & standalone mode lifecycle
  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const updateStandalone = () => {
      const activeStandalone = detectStandaloneMode();
      setIsStandalone(activeStandalone);
      if (activeStandalone) {
        setDeferredPrompt(null);
        setWasInstallCancelled(false);
        setInstallCooldownHelpOpen(false);
        writeSessionFlag(INSTALL_CANCELLED_SESSION_KEY, false);
      }
    };
    mediaQuery?.addEventListener?.('change', updateStandalone);

    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      if (detectStandaloneMode()) return;
      setDeferredPrompt(event);
      setHasSeenInstallPrompt(true);
      setWasInstallCancelled(false);
      setInstallCooldownHelpOpen(false);
      writeSessionFlag(INSTALL_CAPABLE_SESSION_KEY, true);
      writeSessionFlag(INSTALL_CANCELLED_SESSION_KEY, false);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setWasInstallCancelled(false);
      setInstallCooldownHelpOpen(false);
      setHasSeenInstallPrompt(false);
      writeSessionFlag(INSTALL_CAPABLE_SESSION_KEY, false);
      writeSessionFlag(INSTALL_CANCELLED_SESSION_KEY, false);
      addToast({
        title: 'AP Furniture Installed',
        message: 'The app has been added to your device for quick access.',
        type: 'success',
      });
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mediaQuery?.removeEventListener?.('change', updateStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [addToast]);

  // Intentional dismissal of floating popup only (keeps persistent Header/Footer Install button intact)
  const dismissInstallPrompt = useCallback(() => {
    try {
      localStorage.setItem(
        INSTALL_DISMISS_STORAGE_KEY,
        String(Date.now() + INSTALL_DISMISS_DURATION_MS)
      );
    } catch {
      // Ignore storage failures safely
    }
    setIsInstallDismissed(true);
    setInstallCooldownHelpOpen(false);
  }, []);

  const closeInstallHelper = useCallback(() => {
    setInstallCooldownHelpOpen(false);
  }, []);

  const promptInstall = useCallback(async () => {
    if (detectStandaloneMode()) {
      return { outcome: 'already-installed' };
    }

    // Never reuse a consumed beforeinstallprompt event
    if (deferredPrompt) {
      const eventToUse = deferredPrompt;
      setDeferredPrompt(null);
      try {
        await eventToUse.prompt();
        const choiceResult = await eventToUse.userChoice;
        if (choiceResult?.outcome === 'accepted') {
          setWasInstallCancelled(false);
          setInstallCooldownHelpOpen(false);
          writeSessionFlag(INSTALL_CANCELLED_SESSION_KEY, false);
        } else {
          // User cancelled native dialog: preserve retry availability, do NOT mark installed or dismiss
          setWasInstallCancelled(true);
          writeSessionFlag(INSTALL_CANCELLED_SESSION_KEY, true);
          setInstallCooldownHelpOpen(false);
        }
        return choiceResult || { outcome: 'dismissed' };
      } catch {
        setWasInstallCancelled(true);
        writeSessionFlag(INSTALL_CANCELLED_SESSION_KEY, true);
        setInstallCooldownHelpOpen(true);
        return { outcome: 'error' };
      }
    }

    // No active deferredPrompt yet (e.g. cancelled earlier & Chrome paused repeat events, or iOS Safari)
    setInstallCooldownHelpOpen(true);
    addToast({
      title: isIosSafari ? 'Add AP Furniture to Home Screen' : 'Install Ready When Browser Permits',
      message: isIosSafari
        ? 'Tap Share in Safari and select "Add to Home Screen".'
        : 'Chrome paused repeat prompts after cancellation. Refresh or use your browser address bar Install icon to try again.',
      type: 'info',
    });
    return { outcome: isIosSafari ? 'ios-instructions' : 'cooldown' };
  }, [deferredPrompt, isIosSafari, addToast]);

  const setActiveOperation = useCallback((operationKey, isActive) => {
    setActiveOperations((prev) => {
      const next = { ...prev };
      if (isActive) next[operationKey] = true;
      else delete next[operationKey];
      return next;
    });
  }, []);

  const hasActiveOperation = Object.keys(activeOperations).length > 0;
  const isProtectedFlow =
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/order-confirmation') ||
    Boolean(state?.from?.pathname?.startsWith('/checkout')) ||
    hasActiveOperation;

  const applyUpdate = useCallback(async () => {
    if (isUpdatingRef.current || !updateSwFnRef.current) return;
    isUpdatingRef.current = true;
    setIsUpdating(true);
    try {
      await updateSwFnRef.current(true);
    } catch {
      isUpdatingRef.current = false;
      setIsUpdating(false);
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateDismissed(true);
  }, []);

  const canInstallChromium = Boolean(deferredPrompt) && !isStandalone;
  const canShowIosInstall = isIosSafari && !isStandalone;
  const showPersistentInstallAction =
    !isStandalone &&
    (Boolean(deferredPrompt) ||
      wasInstallCancelled ||
      hasSeenInstallPrompt ||
      canShowIosInstall);

  // Floating banner surfaces automatically for fresh deferredPrompt / iOS unless dismissed,
  // or when user explicitly triggers Install App from Header/Footer during browser cooldown.
  const showInstallBanner =
    !isStandalone &&
    !pathname.startsWith('/checkout') &&
    (installCooldownHelpOpen ||
      (!isInstallDismissed &&
        (canInstallChromium || wasInstallCancelled || canShowIosInstall)));

  const showUpdateBanner = needRefresh && !updateDismissed && !isProtectedFlow;

  const value = useMemo(
    () => ({
      isOnline,
      isStandalone,
      canInstallChromium,
      canShowIosInstall,
      wasInstallCancelled,
      installCooldownHelpOpen,
      isInstallDismissed,
      showPersistentInstallAction,
      showInstallBanner,
      promptInstall,
      dismissInstallPrompt,
      closeInstallHelper,
      needRefresh,
      showUpdateBanner,
      isUpdating,
      isUpdateDeferred: needRefresh && isProtectedFlow,
      applyUpdate,
      dismissUpdate,
      setActiveOperation,
    }),
    [
      isOnline,
      isStandalone,
      canInstallChromium,
      canShowIosInstall,
      wasInstallCancelled,
      installCooldownHelpOpen,
      isInstallDismissed,
      showPersistentInstallAction,
      showInstallBanner,
      promptInstall,
      dismissInstallPrompt,
      closeInstallHelper,
      needRefresh,
      showUpdateBanner,
      isUpdating,
      isProtectedFlow,
      applyUpdate,
      dismissUpdate,
      setActiveOperation,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
};

export const usePwa = () => {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa must be used within a PwaProvider');
  }
  return ctx;
};
