import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ArrowRight,
  Phone,
  Clock,
  Compass,
  PackageCheck,
  MessageSquare,
  LogOut,
  LogIn,
  UserPlus,
  Pencil,
  Check,
  AlertCircle,
  RefreshCw,
  Download,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useCatalog } from '../../context/CatalogContext';
import { usePwa } from '../../context/PwaContext';
import { formatPrice } from '../../utils/formatters';

export const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { products, categories } = useCatalog();
  const { showPersistentInstallAction, promptInstall } = usePwa();
  const {
    currentUser,
    customerProfile,
    profileLoading,
    profileError,
    isAuthenticated,
    logout,
    retryProfileSetup,
    updateCustomerDisplayName,
  } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameEditError, setNameEditError] = useState('');
  const [isRetryingProfile, setIsRetryingProfile] = useState(false);

  const resolvedDisplayName =
    customerProfile?.displayName ||
    currentUser?.displayName ||
    'AP Furniture Customer';

  const handleOpenEditName = () => {
    setEditedName(customerProfile?.displayName || currentUser?.displayName || '');
    setNameEditError('');
    setIsEditingName(true);
  };

  const handleSaveDisplayName = async (e) => {
    e.preventDefault();
    if (isSavingName) return;
    if (!editedName.trim()) {
      setNameEditError('Display name cannot be empty.');
      return;
    }

    setIsSavingName(true);
    setNameEditError('');
    try {
      await updateCustomerDisplayName(editedName);
      setIsEditingName(false);
      addToast({
        title: 'Profile Updated',
        message: 'Your display name has been updated.',
        type: 'info',
      });
    } catch (err) {
      setNameEditError(err.message || 'Unable to update display name.');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleRetryProfile = async () => {
    if (isRetryingProfile) return;
    setIsRetryingProfile(true);
    try {
      await retryProfileSetup();
      addToast({
        title: 'Profile Synced',
        message: 'Your customer profile has been saved.',
        type: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Profile Sync Failed',
        message: err.message || 'Unable to create profile right now.',
        type: 'info',
      });
    } finally {
      setIsRetryingProfile(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setIsAccountModalOpen(false);
      setIsMobileMenuOpen(false);
      addToast({
        title: 'Signed Out',
        message: 'You have been signed out safely. Your shopping bag is preserved.',
        type: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Sign Out Notice',
        message: err.message || 'Unable to sign out right now.',
        type: 'info',
      });
    }
  };

  // Track scroll state for enhanced shadow
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Focus search input when overlay opens
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current.focus(), 100);
    }
  }, [isSearchOpen]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen || isSearchOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isMobileMenuOpen, isSearchOpen]);

  // Filter products for live search preview
  const filteredProducts = searchQuery.trim()
    ? products.filter(
        (item) =>
          (item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.categoryName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.material || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.sku || '').toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5)
    : [];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchOpen(false);
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Shop All', path: '/shop' },
    { label: 'Categories', path: '/categories' },
    { label: 'My Orders', path: '/my-orders' },
    { label: 'Our Story', path: '/about' },
    { label: 'Contact & Studios', path: '/contact' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#FAF9F6]/95 backdrop-blur-md shadow-soft border-b border-gray-200/50'
          : 'bg-[#FAF9F6] border-b border-gray-200/40'
      }`}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between gap-2 h-16 sm:h-20">
          {/* Left: Mobile Menu Trigger + Logo */}
          <div className="flex items-center gap-1.5 min-[375px]:gap-2.5 sm:gap-4 min-w-0 lg:shrink-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-brandText hover:text-primary rounded-lg focus:outline-none shrink-0"
              aria-label="Open mobile navigation"
            >
              <Menu className="w-6 h-6 shrink-0" />
            </button>

            <Logo compactOnMobile />
          </div>

          {/* Center: Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium shrink-0">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `transition-colors duration-200 py-1.5 relative whitespace-nowrap ${
                    isActive
                      ? 'text-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary'
                      : 'text-brandText/80 hover:text-primary'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Search, Install, Account, Wishlist, Cart Actions */}
          <div className="flex items-center gap-0.5 min-[375px]:gap-1.5 sm:gap-2 shrink-0 -mr-1.5 sm:mr-0">
            {showPersistentInstallAction && (
              <button
                type="button"
                onClick={promptInstall}
                aria-label="Install AP Furniture App"
                title="Install AP Furniture App"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-primary/25 bg-secondary-light/80 text-primary hover:bg-primary hover:text-brandBg text-xs font-semibold transition-colors shrink-0 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">Install App</span>
              </button>
            )}

            {/* Search Trigger */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="p-2 xl:p-2.5 text-brandText hover:text-primary hover:bg-secondary/40 rounded-full transition-colors flex items-center gap-2 shrink-0"
              aria-label="Search furniture catalog"
            >
              <Search className="w-5 h-5 shrink-0" />
              <span className="hidden 2xl:inline text-xs font-normal text-brandText-muted whitespace-nowrap">
                Search pieces...
              </span>
            </button>

            {/* Account Icon - visible sm+, accessible in mobile menu on <sm */}
            <button
              onClick={() => setIsAccountModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 p-2 xl:p-2.5 text-brandText hover:text-primary hover:bg-secondary/40 rounded-full transition-colors relative shrink-0"
              aria-label={
                isAuthenticated
                  ? `Account for ${currentUser?.displayName || currentUser?.email || 'customer'}`
                  : 'Sign in or create account'
              }
            >
              <User className="w-5 h-5 shrink-0" />
              {isAuthenticated && (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 absolute top-2 right-2 xl:hidden" />
                  <span className="hidden xl:inline text-xs font-medium text-primary max-w-[96px] truncate">
                    {currentUser?.displayName?.split(' ')[0] || 'Account'}
                  </span>
                </>
              )}
            </button>

            {/* Wishlist Link with Live Badge */}
            <Link
              to="/wishlist"
              className="p-2 xl:p-2.5 text-brandText hover:text-primary hover:bg-secondary/40 rounded-full transition-colors relative shrink-0"
              aria-label={`Wishlist with ${wishlistCount} items`}
            >
              <Heart className="w-5 h-5 shrink-0" />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 w-4 h-4 bg-accent text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart Button with Live Badge */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="p-2 xl:p-2.5 text-brandText hover:text-primary hover:bg-secondary/40 rounded-full transition-colors relative flex items-center gap-1.5 shrink-0"
              aria-label={`Shopping bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-5 h-5 text-primary shrink-0" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 w-4 h-4 bg-primary text-secondary-light text-[10px] font-bold rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ==================== INTERACTIVE SEARCH MODAL ==================== */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="min-h-screen px-4 pt-16 pb-20 text-center sm:p-0 flex items-start justify-center">
            <div
              className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 mt-12 text-left relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2 text-primary font-serif font-bold text-lg">
                  <Search className="w-5 h-5" />
                  <span>Search AP Furniture</span>
                </div>
                <button
                  onClick={() => setIsSearchOpen(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                  aria-label="Close search"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Input */}
              <form onSubmit={handleSearchSubmit} className="mt-4">
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search for solid oak tables, velvet armchairs, beds..."
                    className="w-full pl-4 pr-12 py-3.5 bg-brandBg border border-gray-200 rounded-2xl text-base text-brandText placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 top-2 bottom-2 px-4 bg-primary text-secondary-light rounded-xl hover:bg-primary-dark transition-colors flex items-center justify-center"
                    aria-label="Submit search"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Quick Category Badges */}
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                <span className="text-xs text-brandText-muted">Quick filters:</span>
                {categories.slice(0, 4).map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/shop?category=${cat.id}`);
                    }}
                    className="text-xs px-3 py-1 rounded-full bg-secondary text-brandText hover:bg-secondary-dark/40 transition-colors"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Live Search Results */}
              {searchQuery.trim() && (
                <div className="mt-6 border-t border-gray-100 pt-4">
                  <h6 className="text-xs font-semibold uppercase text-brandText-muted tracking-wider mb-3">
                    Matching Products ({filteredProducts.length})
                  </h6>
                  {filteredProducts.length === 0 ? (
                    <p className="text-sm text-gray-500 py-4 text-center">
                      No matching furniture found for "{searchQuery}". Try exploring our categories.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredProducts.map((product) => (
                        <div
                          key={product.id}
                          onClick={() => {
                            setIsSearchOpen(false);
                            navigate(`/product/${product.id}`);
                          }}
                          className="flex items-center gap-4 p-2.5 rounded-xl hover:bg-secondary-light cursor-pointer transition-colors"
                        >
                          <img
                            src={product.image}
                            alt={`${product.name} preview thumbnail`}
                            onError={(e) => {
                              e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                            }}
                            className="w-14 h-14 object-cover rounded-lg bg-gray-100 flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-brandText truncate">
                              {product.name}
                            </h4>
                            <p className="text-xs text-brandText-muted truncate">
                              {product.categoryName} • {product.material}
                            </p>
                          </div>
                          <div className="text-sm font-bold text-primary">
                            {formatPrice(product.price)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== ACCOUNT PREVIEW MODAL ==================== */}
      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in"
          onClick={() => setIsAccountModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsAccountModalOpen(false)}
              className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-600 rounded-full"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pt-2">
              <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-primary mx-auto mb-4 border border-accent/20">
                <User className="w-7 h-7" />
              </div>
              {isAuthenticated ? (
                <>
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-700">
                    Signed In
                  </span>

                  {isEditingName ? (
                    <form onSubmit={handleSaveDisplayName} className="mt-2 space-y-2.5 text-left">
                      <label
                        htmlFor="account-display-name"
                        className="block text-[11px] font-bold uppercase tracking-wider text-brandText-muted"
                      >
                        Display Name
                      </label>
                      <input
                        id="account-display-name"
                        type="text"
                        value={editedName}
                        onChange={(e) => {
                          setEditedName(e.target.value);
                          if (nameEditError) setNameEditError('');
                        }}
                        maxLength={100}
                        placeholder="Enter your name"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#FAF9F6] text-sm text-brandText focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                      {nameEditError && (
                        <p className="text-xs text-red-600">{nameEditError}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={isSavingName}
                          className="flex-1 btn-primary py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSavingName ? 'Saving...' : 'Save Name'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingName(false);
                            setNameEditError('');
                          }}
                          className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-brandText-muted hover:text-brandText"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-2 mt-1">
                        <h3 className="font-serif text-2xl font-bold text-primary">
                          {resolvedDisplayName}
                        </h3>
                        <button
                          type="button"
                          onClick={handleOpenEditName}
                          className="p-1.5 text-brandText-muted hover:text-primary hover:bg-secondary-light rounded-lg transition-colors"
                          aria-label="Edit display name"
                          title="Edit display name"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm text-brandText-muted mt-1 break-all">
                        {customerProfile?.email || currentUser?.email}
                      </p>
                      {!profileLoading && (profileError || !customerProfile) && (
                        <div className="mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left space-y-2">
                          <div className="flex items-start gap-2 text-xs text-amber-900">
                            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                            <span>
                              {profileError ||
                                'Customer profile is not synced to Cloud Firestore yet.'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleRetryProfile}
                            disabled={isRetryingProfile}
                            className="w-full py-2 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                isRetryingProfile ? 'animate-spin' : ''
                              }`}
                            />
                            <span>
                              {isRetryingProfile
                                ? 'Saving Profile...'
                                : 'Retry Profile Setup'}
                            </span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  <h3 className="font-serif text-2xl font-bold text-primary">
                    Customer Account & Orders
                  </h3>
                  <p className="text-sm text-brandText-muted mt-1.5">
                    Sign in or create an account to complete checkout and track deliveries.
                  </p>
                </>
              )}
            </div>

            <div className="mt-6 space-y-3">
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/my-orders"
                    onClick={() => setIsAccountModalOpen(false)}
                    className={({ isActive }) =>
                      `w-full py-3.5 px-4 flex items-center justify-center gap-2 group text-sm font-semibold rounded-xl transition-all shadow-soft ${
                        isActive
                          ? 'bg-primary text-white ring-2 ring-accent/60'
                          : 'btn-primary'
                      }`
                    }
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>View My Orders & Tracking</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </NavLink>
                  <NavLink
                    to="/my-messages"
                    onClick={() => setIsAccountModalOpen(false)}
                    className={({ isActive }) =>
                      `w-full py-3 px-4 flex items-center justify-center gap-2 text-xs font-semibold rounded-xl border transition-all ${
                        isActive
                          ? 'bg-primary/10 text-primary border-primary/40 ring-1 ring-primary/20'
                          : 'btn-secondary border-gray-200'
                      }`
                    }
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-primary" />
                    <span>My Messages & Inquiries</span>
                  </NavLink>
                  <NavLink
                    to="/wishlist"
                    onClick={() => setIsAccountModalOpen(false)}
                    className={({ isActive }) =>
                      `w-full py-3 px-4 flex items-center justify-center gap-2 text-xs font-semibold rounded-xl border transition-all ${
                        isActive
                          ? 'bg-primary/10 text-primary border-primary/40 ring-1 ring-primary/20'
                          : 'btn-secondary border-gray-200'
                      }`
                    }
                  >
                    <Heart className="w-3.5 h-3.5 text-accent" />
                    <span>Saved Wishlist ({wishlistCount})</span>
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-3 rounded-full border border-red-200 text-red-700 hover:bg-red-50 flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                  {showPersistentInstallAction && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountModalOpen(false);
                        promptInstall();
                      }}
                      className="w-full py-2.5 rounded-full border border-primary/30 text-primary hover:bg-secondary-light flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Install App</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setIsAccountModalOpen(false)}
                    className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 group text-sm font-semibold shadow-soft"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsAccountModalOpen(false)}
                    className="w-full btn-outline py-3 flex items-center justify-center gap-2 text-xs font-semibold"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Create Account</span>
                  </Link>
                  <Link
                    to="/wishlist"
                    onClick={() => setIsAccountModalOpen(false)}
                    className="w-full btn-secondary py-3 flex items-center justify-center gap-2 text-xs font-semibold border border-gray-200"
                  >
                    <Heart className="w-3.5 h-3.5 text-accent" />
                    <span>Saved Wishlist ({wishlistCount})</span>
                  </Link>
                </>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-center gap-2 text-xs text-brandText-muted">
              <Clock className="w-3.5 h-3.5 text-accent" />
              <span>Concierge support available 9 AM – 9 PM IST</span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MOBILE NAVIGATION DRAWER ==================== */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative w-4/5 max-w-sm bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-300">
            {/* Drawer Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-2 bg-[#FAF9F6]">
              <Logo showTagline={false} compactOnMobile />
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-brandText-muted hover:text-brandText rounded-full shrink-0"
                aria-label="Close menu"
              >
                <X className="w-5 h-5 shrink-0" />
              </button>
            </div>

            {/* Navigation links */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-brandText-muted mb-2 px-3">
                  Menu
                </p>
                {navLinks.map((link) => (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `block px-3 py-2.5 rounded-xl font-medium text-base transition-colors ${
                        isActive
                          ? 'bg-secondary text-primary font-bold'
                          : 'text-brandText hover:bg-secondary/40'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </div>

              {/* Account & Orders Quick Access */}
              <div className="pt-4 border-t border-gray-100 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-brandText-muted mb-2 px-3">
                  Account & Saved
                </p>

                {isAuthenticated ? (
                  <>
                    <div className="px-3 py-2.5 rounded-xl bg-secondary-light border border-secondary-dark/30 mb-1">
                      <p className="text-xs font-bold text-primary truncate">
                        {currentUser?.displayName || 'Customer Account'}
                      </p>
                      <p className="text-[11px] text-brandText-muted truncate">
                        {currentUser?.email}
                      </p>
                    </div>
                    <NavLink
                      to="/my-orders"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                          isActive
                            ? 'text-primary bg-secondary/70 font-semibold'
                            : 'text-brandText hover:text-primary hover:bg-secondary/30'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <PackageCheck className="w-4 h-4 text-primary shrink-0" />
                        <span>My Orders</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                    </NavLink>
                    <NavLink
                      to="/my-messages"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                          isActive
                            ? 'text-primary bg-secondary/70 font-semibold'
                            : 'text-brandText hover:text-primary hover:bg-secondary/30'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                        <span>My Messages</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                    </NavLink>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setIsAccountModalOpen(true);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-brandText hover:text-primary hover:bg-secondary/30 rounded-lg transition-colors text-left"
                    >
                      <span className="flex items-center gap-2.5">
                        <User className="w-4 h-4 text-primary shrink-0" />
                        <span>Account Details</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors text-left"
                    >
                      <span className="flex items-center gap-2.5">
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Sign Out</span>
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-primary hover:bg-secondary/40 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <LogIn className="w-4 h-4 text-primary shrink-0" />
                        <span>Sign In</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-brandText hover:text-primary hover:bg-secondary/30 rounded-lg transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <UserPlus className="w-4 h-4 text-primary shrink-0" />
                        <span>Create Account</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                    </Link>
                  </>
                )}

                {showPersistentInstallAction && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      promptInstall();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-primary bg-secondary-light/70 hover:bg-secondary/60 rounded-lg transition-colors text-left mt-1"
                  >
                    <span className="flex items-center gap-2.5">
                      <Download className="w-4 h-4 text-primary shrink-0" />
                      <span>Install AP Furniture App</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                  </button>
                )}

                <Link
                  to="/wishlist"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-brandText hover:text-primary hover:bg-secondary/30 rounded-lg transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-primary shrink-0" />
                    <span>Saved Wishlist ({wishlistCount})</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" />
                </Link>
              </div>

              {/* Categories list */}
              <div className="pt-4 border-t border-gray-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-brandText-muted mb-2 px-3">
                  Shop by Room
                </p>
                <div className="space-y-1">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/shop?category=${cat.id}`}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 text-sm text-brandText hover:text-primary hover:bg-secondary/30 rounded-lg transition-colors"
                    >
                      <span>{cat.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Studio Info */}
              <div className="p-4 rounded-2xl bg-secondary-light border border-secondary-dark/30 space-y-2 text-xs text-brandText">
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <Compass className="w-4 h-4 text-accent" />
                  <span>AP Flagship Experience Centres</span>
                </div>
                <p className="text-brandText-muted">
                  Indiranagar, Bengaluru • Jubilee Hills, Hyderabad • BKC, Mumbai
                </p>
                <div className="flex items-center gap-2 pt-1 text-primary">
                  <Phone className="w-3.5 h-3.5 text-accent" />
                  <span>+91 (080) 4123-8890</span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="p-5 border-t border-gray-100 bg-[#FAF9F6]">
              <Link
                to="/shop"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full btn-primary py-3"
              >
                Explore Full Catalog
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
