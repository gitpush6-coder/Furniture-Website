import React from 'react';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { AppRoutes } from './routes/AppRoutes';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ToastProvider } from './context/ToastContext';
import { PwaProvider } from './context/PwaContext';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { OfflineNoticeBanner } from './components/pwa/OfflineNoticeBanner';
import { InstallAppPrompt } from './components/pwa/InstallAppPrompt';
import { UpdateAvailableBanner } from './components/pwa/UpdateAvailableBanner';

export function App() {
  return (
    <ToastProvider>
      <PwaProvider>
        <AuthProvider>
          <CatalogProvider>
            <WishlistProvider>
              <CartProvider>
                <div className="flex flex-col min-h-screen bg-[#FAF9F6] text-[#252525]">
                  {/* 1. Announcement Bar */}
                  <AnnouncementBar />

                  {/* Offline Status Indicator (only visible offline) */}
                  <OfflineNoticeBanner />

                  {/* 2. Responsive Header with Navigation and Search */}
                  <Header />

                  {/* Application Routed Pages */}
                  <div className="flex-1">
                    <AppRoutes />
                  </div>

                  {/* 20. Complete Footer */}
                  <Footer />

                  {/* Slide-over Shopping Cart Drawer */}
                  <CartDrawer />

                  {/* Subtle PWA Install & Update UI */}
                  <InstallAppPrompt />
                  <UpdateAvailableBanner />
                </div>
              </CartProvider>
            </WishlistProvider>
          </CatalogProvider>
        </AuthProvider>
      </PwaProvider>
    </ToastProvider>
  );
}

export default App;
