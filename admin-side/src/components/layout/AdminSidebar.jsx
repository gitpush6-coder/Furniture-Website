import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Armchair,
  Layers,
  ShoppingBag,
  Users,
  MessageSquare,
  Settings,
  X,
  ShieldCheck,
} from 'lucide-react';

export const ADMIN_NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Catalog',
    items: [
      { label: 'Products', to: '/products', icon: Armchair },
      { label: 'Categories', to: '/categories', icon: Layers },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Orders', to: '/orders', icon: ShoppingBag },
      { label: 'Messages', to: '/messages', icon: MessageSquare },
      { label: 'Customers', to: '/customers', icon: Users },
    ],
  },
  {
    title: 'Configuration',
    items: [{ label: 'Settings', to: '/settings', icon: Settings }],
  },
];

export const AdminSidebar = ({ mobileOpen, onClose }) => {
  const navContent = (
    <div className="flex flex-col h-full bg-[#244B3C] text-[#FAF9F6]">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#B99A62] text-[#19352A] flex items-center justify-center font-serif font-bold text-base shadow-xs">
            AP
          </div>
          <div>
            <span className="font-serif text-base font-bold tracking-tight block leading-none">
              AP Furniture
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#DECDB0] mt-1 block">
              Admin Console
            </span>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#EAE4D8] hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Grouped Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto" aria-label="Admin Navigation">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <span className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#DECDB0]/70 block">
              {group.title}
            </span>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#FAF9F6] text-[#244B3C] font-semibold shadow-soft'
                        : 'text-[#EAE4D8]/90 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 ${
                          isActive ? 'text-[#244B3C]' : 'text-[#DECDB0]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Security Badge */}
      <div className="p-3 m-3 rounded-xl bg-[#19352A] border border-white/10 text-xs space-y-1">
        <div className="flex items-center gap-2 text-[#DECDB0] font-semibold text-[11px]">
          <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Isolated Admin Portal</span>
        </div>
        <p className="text-[10px] text-[#EAE4D8]/75 leading-relaxed">
          Verified via Firebase Auth and Firestore admin rules.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-60 lg:flex-shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-elevated">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
