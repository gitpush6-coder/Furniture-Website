import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, LogOut, Save, Mail, Phone, Truck, User, Store } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/common/LoadingState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import {
  getStoreSettings,
  saveStoreSettings,
  DEFAULT_STORE_SETTINGS,
} from '../services/settingsAdminService';
import { formatDateTime } from '../utils/formatters';

export const SettingsPage = () => {
  const { adminUser, adminProfile, updateDisplayName, adminLogout } = useAdminAuth();
  const { addToast } = useToast();

  const [displayNameInput, setDisplayNameInput] = useState(
    adminProfile?.displayName || adminUser?.displayName || ''
  );
  const [savingAdmin, setSavingAdmin] = useState(false);

  const [storeForm, setStoreForm] = useState({
    storeName: DEFAULT_STORE_SETTINGS.storeName,
    conciergePhone: '',
    conciergeEmail: '',
    freeDeliveryThreshold: String(DEFAULT_STORE_SETTINGS.freeDeliveryThreshold),
  });
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [settingsError, setSettingsError] = useState(null);
  const [savingStore, setSavingStore] = useState(false);

  useEffect(() => {
    document.title = 'Admin Settings | AP Furniture Admin';
  }, []);

  useEffect(() => {
    setDisplayNameInput(adminProfile?.displayName || adminUser?.displayName || '');
  }, [adminProfile, adminUser]);

  const loadSettings = useCallback(async () => {
    setLoadingSettings(true);
    setSettingsError(null);
    try {
      const data = await getStoreSettings();
      setStoreForm({
        storeName: data.storeName,
        conciergePhone: data.conciergePhone,
        conciergeEmail: data.conciergeEmail,
        freeDeliveryThreshold: String(data.freeDeliveryThreshold ?? 9999),
      });
    } catch (err) {
      setSettingsError(err);
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveAdminName = async (e) => {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      await updateDisplayName(displayNameInput);
      addToast({
        title: 'Admin Profile Updated',
        message: 'Display name saved cleanly.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Update Failed',
        message: err?.message || 'Unable to update display name.',
        type: 'error',
      });
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleSaveStore = async (e) => {
    e.preventDefault();
    setSavingStore(true);
    try {
      await saveStoreSettings({
        ...storeForm,
        freeDeliveryThreshold: Number(storeForm.freeDeliveryThreshold),
      });
      addToast({
        title: 'Storefront Settings Saved',
        message: 'Store contact details and delivery threshold updated in Firestore.',
        type: 'success',
      });
      loadSettings();
    } catch (err) {
      addToast({
        title: 'Save Failed',
        message: err?.message || 'Could not save storeSettings.',
        type: 'error',
      });
    } finally {
      setSavingStore(false);
    }
  };

  return (
    <AdminLayout title="Settings">
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Admin Profile & Session Card */}
          <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#244B3C]" />
                <h2 className="font-serif text-xl font-bold text-[#244B3C]">
                  Administrator Profile
                </h2>
              </div>
              <button
                type="button"
                onClick={adminLogout}
                className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-[#252525] hover:bg-red-50 hover:text-red-700 hover:border-red-200 inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                <span className="text-[#626262] block">Authenticated Email</span>
                <strong className="text-[#244B3C] font-semibold mt-0.5 block break-all">
                  {adminProfile?.email || adminUser?.email || 'N/A'}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                <span className="text-[#626262] block">Authorization Status</span>
                <strong className="text-emerald-700 font-semibold mt-0.5 block">
                  Active ({adminProfile?.role || 'admin'})
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70 sm:col-span-2">
                <span className="text-[#626262] block">Admin UID &amp; Last Updated</span>
                <span className="font-mono text-[11px] text-[#252525] mt-0.5 block">
                  {adminUser?.uid} · Updated {formatDateTime(adminProfile?.updatedAt)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveAdminName} className="space-y-3 pt-2 border-t border-gray-100">
              <label className="block text-xs font-semibold text-[#244B3C]">
                Display Name
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    maxLength={100}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingAdmin}
                  className="px-4 py-2.5 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingAdmin ? 'Saving...' : 'Save Name'}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#626262]">
                Role, active status, email, and UID are strictly protected in <code className="font-mono">firestore.rules</code> and cannot be edited from the client.
              </p>
            </form>
          </section>

          {/* Store Contact & Delivery Threshold Configuration */}
          <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-5">
            <div className="pb-4 border-b border-gray-100">
              <h2 className="font-serif text-xl font-bold text-[#244B3C]">
                Storefront &amp; Delivery Settings
              </h2>
              <p className="text-xs text-[#626262] mt-1">
                Stored in <code className="font-mono">storeSettings/storefront</code>. Payment remains strictly Cash on Delivery (COD).
              </p>
            </div>

            {loadingSettings ? (
              <LoadingState message="Loading store settings..." />
            ) : settingsError ? (
              <ErrorBanner
                status={settingsError.status}
                title="Unable to load storefront settings"
                message={settingsError.message}
                onRetry={loadSettings}
              />
            ) : (
              <form onSubmit={handleSaveStore} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                    Storefront Name *
                  </label>
                  <div className="relative">
                    <Store className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={storeForm.storeName}
                      maxLength={120}
                      required
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, storeName: e.target.value }))
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                    Verified Business Phone (Optional)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={storeForm.conciergePhone}
                      placeholder="Not configured yet"
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, conciergePhone: e.target.value }))
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                    Verified Business Email (Optional)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={storeForm.conciergeEmail}
                      placeholder="Not configured yet"
                      onChange={(e) =>
                        setStoreForm((prev) => ({ ...prev, conciergeEmail: e.target.value }))
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#244B3C] mb-1">
                    Free White-Glove Delivery Threshold (₹)
                  </label>
                  <div className="relative">
                    <Truck className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={storeForm.freeDeliveryThreshold}
                      onChange={(e) =>
                        setStoreForm((prev) => ({
                          ...prev,
                          freeDeliveryThreshold: e.target.value,
                        }))
                      }
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingStore}
                    className="px-5 py-2.5 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingStore ? 'Saving...' : 'Save Settings'}</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
};
