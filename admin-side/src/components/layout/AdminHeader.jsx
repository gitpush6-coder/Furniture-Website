import React from 'react';
import { Menu, LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';

export const AdminHeader = ({ title = 'Dashboard', onOpenMobileMenu }) => {
  const { adminUser, adminProfile, adminLogout } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await adminLogout();
    navigate('/login', { replace: true });
  };

  const displayName =
    adminProfile?.displayName || adminUser?.displayName || 'AP Furniture Admin';
  const email = adminProfile?.email || adminUser?.email || '';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80">
      <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-1.5 rounded-xl border border-gray-200 text-[#244B3C] hover:bg-[#EAE4D8]/40 transition-colors flex-shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B99A62] block leading-none">
              AP Furniture Operations
            </span>
            <h1 className="font-serif text-base sm:text-lg font-bold text-[#244B3C] truncate mt-0.5 leading-tight">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[#FAF9F6] border border-gray-200/80">
            <div className="w-6 h-6 rounded-lg bg-[#244B3C] text-[#FAF9F6] flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div className="text-right leading-tight">
              <span className="text-xs font-bold text-[#252525] block max-w-[140px] truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-[#626262] block max-w-[160px] truncate">
                {email}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-[#252525] hover:border-red-300 hover:bg-red-50 hover:text-red-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
