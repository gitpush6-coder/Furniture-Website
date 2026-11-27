import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PackageCheck,
  ShoppingBag,
  ArrowRight,
  Calendar,
  Banknote,
  RotateCcw,
  Sparkles,
  ChevronRight,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { getFirestoreOrdersByCustomer } from '../services/orderService';
import { OrderStatusBadge } from '../components/orders/OrderStatusBadge';
import { formatPrice } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { usePwa } from '../context/PwaContext';
import { OfflineConnectionCard } from '../components/pwa/OfflineConnectionCard';
import { reorderItems } from '../utils/reorderHelper';

export const MyOrdersPage = () => {
  const { addToCart, setIsCartOpen } = useCart();
  const { addToast } = useToast();
  const { currentUser, loading: authLoading } = useAuth();
  const { getProductById } = useCatalog();
  const { isOnline } = usePwa();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrders = useCallback(async () => {
    if (authLoading) return;
    if (!currentUser?.uid || navigator.onLine === false) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const cloudOrders = await getFirestoreOrdersByCustomer(currentUser.uid);
      const sortedCloud = [...cloudOrders].sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setOrders(sortedCloud);
    } catch (err) {
      setOrders([]);
      setError(
        err?.message || 'Unable to retrieve your orders from Cloud Firestore.'
      );
    } finally {
      setLoading(false);
    }
  }, [authLoading, currentUser?.uid]);

  useEffect(() => {
    document.title = 'My Orders — Order History & Tracking | AP Furniture';
    if (isOnline) {
      loadOrders();
    } else {
      setOrders([]);
      setLoading(false);
    }
  }, [loadOrders, isOnline]);

  useEffect(() => {
    const handleRefreshOnReturn = () => {
      if (document.visibilityState === 'visible') {
        loadOrders();
      }
    };
    window.addEventListener('focus', loadOrders);
    document.addEventListener('visibilitychange', handleRefreshOnReturn);
    return () => {
      window.removeEventListener('focus', loadOrders);
      document.removeEventListener('visibilitychange', handleRefreshOnReturn);
    };
  }, [loadOrders]);

  const handleReorder = (order) => {
    reorderItems(order.items, {
      addToCart,
      addToast,
      setIsCartOpen,
      getCatalogProduct: getProductById,
    });
  };

  const renderOrderCard = (order) => {
    const totalItemsCount = (order.items || []).reduce(
      (sum, item) => sum + (item.quantity || 1),
      0
    );

    const formattedDate = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'Recent Order';

    const displayTotal = order.estimatedTotal || order.subtotal || 0;

    return (
      <article
        key={order.orderId}
        className="bg-white rounded-3xl border border-gray-200/70 shadow-soft overflow-hidden transition-all duration-300 hover:border-primary/30"
      >
        {/* Top Order Card Header */}
        <div className="p-5 sm:p-6 bg-[#FAF9F6]/80 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div>
              <span className="text-[11px] text-brandText-muted uppercase tracking-wider block font-semibold">
                Order Reference
              </span>
              <strong className="font-mono text-sm sm:text-base text-primary font-bold">
                {order.orderId}
              </strong>
            </div>

            <div className="h-6 w-px bg-gray-200 hidden sm:block" />

            <div>
              <span className="text-[11px] text-brandText-muted uppercase tracking-wider block font-semibold">
                Date Placed
              </span>
              <span className="text-xs sm:text-sm text-brandText font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-accent" />
                {formattedDate}
              </span>
            </div>
          </div>

          {/* Status Badges */}
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.orderStatus} />
          </div>
        </div>

        {/* Middle Card Content: Product Thumbnails & Names */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            <div className="flex items-center -space-x-3 overflow-hidden flex-shrink-0">
              {(order.items || []).slice(0, 4).map((item, idx) => (
                <img
                  key={item.cartLineId || item.productId || item.id || idx}
                  src={item.image || '/images/products/ap-101-sofa-primary.jpg'}
                  alt={item.name}
                  onError={(e) => {
                    e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                  }}
                  className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-2xl bg-gray-50 border-2 border-white shadow-xs"
                />
              ))}
              {(order.items || []).length > 4 && (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-secondary flex items-center justify-center text-xs font-bold text-primary border-2 border-white shadow-xs">
                  +{order.items.length - 4}
                </div>
              )}
            </div>

            <div className="space-y-1.5 flex-1 min-w-0">
              <span className="text-xs font-bold text-accent uppercase tracking-wider block">
                {totalItemsCount} {totalItemsCount === 1 ? 'Creation' : 'Creations'}
              </span>
              <h3 className="font-serif text-base sm:text-lg font-bold text-brandText truncate">
                {(order.items || []).map((i) => i.name).join(', ')}
              </h3>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {(order.items || []).slice(0, 2).map((item, i) => (
                  <React.Fragment key={i}>
                    {item.selectedColor && (
                      <span className="bg-secondary-light/80 text-brandText text-[11px] font-medium px-2 py-0.5 rounded-md">
                        {item.selectedColor}
                      </span>
                    )}
                    {item.selectedMaterial && (
                      <span className="bg-gray-100 text-brandText text-[11px] font-medium px-2 py-0.5 rounded-md">
                        {item.selectedMaterial}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col justify-between lg:justify-end items-start sm:items-center lg:items-end gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-gray-100">
            <div className="text-left sm:text-right">
              <span className="text-[11px] text-brandText-muted uppercase tracking-wider block font-semibold">
                Total Payable (COD)
              </span>
              <span className="text-lg sm:text-xl font-bold text-primary font-serif">
                {formatPrice(displayTotal)}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-brandText-muted mt-0.5">
                <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {order.paymentMethod === 'COD' ? 'Cash on Delivery' : order.paymentMethod}
                </span>
                <span className="text-gray-300">•</span>
                <span
                  className={
                    order.paymentStatus === 'Paid'
                      ? 'text-emerald-700 font-semibold'
                      : 'text-amber-800 font-medium'
                  }
                >
                  {order.paymentStatus || 'Pending'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                onClick={() => handleReorder(order)}
                className="btn-secondary px-3.5 py-2 text-xs font-semibold border border-gray-200 hover:border-primary/40 inline-flex items-center gap-1.5 transition-colors"
                title="Add available items to shopping bag"
              >
                <RotateCcw className="w-3.5 h-3.5 text-primary" />
                <span>Reorder</span>
              </button>

              <Link
                to={`/my-orders/${order.orderId}`}
                className="btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shadow-soft transition-all"
              >
                <span>View Order Details</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-8 sm:py-12">
      <div className="container-custom">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-brandText-muted mb-6"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-brandText font-medium">My Orders</span>
        </nav>

        {/* Page Header */}
        <div className="border-b border-gray-200/60 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <PackageCheck className="w-4 h-4 text-primary" />
              <span>Purchase History & Logistics</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
              My Orders
            </h1>
            <p className="text-brandText-muted text-sm sm:text-base mt-2">
              Keep track of your furniture orders and delivery progress.
            </p>
          </div>

          <Link
            to="/shop"
            className="text-xs sm:text-sm font-semibold text-primary hover:text-accent transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>Explore Furniture</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* ==================== OFFLINE GUARD ==================== */}
        {!isOnline ? (
          <OfflineConnectionCard
            title="Connect to View My Orders"
            message="Order history, delivery tracking, and Cash on Delivery payment statuses are fetched live from Cloud Firestore and are not cached offline."
            onRetry={loadOrders}
          />
        ) : (
          <>
            {/* ==================== LOADING STATE ==================== */}
            {(loading || authLoading) && (
          <div className="space-y-4">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white rounded-3xl p-6 border border-gray-200/70 shadow-soft animate-pulse space-y-4"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-44 bg-gray-200 rounded-lg" />
                  <div className="h-6 w-24 bg-gray-200 rounded-full" />
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gray-200" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-2/3 bg-gray-200 rounded" />
                    <div className="h-3 w-1/3 bg-gray-200 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ==================== ERROR STATE WITH RETRY ==================== */}
        {!loading && !authLoading && error && (
          <div
            role="alert"
            className="mb-6 p-5 bg-red-50 border border-red-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 text-sm text-red-900">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Could not load cloud orders</p>
                <p className="text-xs sm:text-sm text-red-800 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadOrders}
              className="btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-2 self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* ==================== EMPTY ORDERS STATE ==================== */}
        {!loading && !authLoading && !error && orders.length === 0 && (
          <div className="max-w-xl mx-auto text-center py-16 px-6 bg-white rounded-3xl border border-gray-200/70 shadow-soft">
            <div className="w-20 h-20 rounded-3xl bg-secondary-light flex items-center justify-center text-primary/70 mx-auto mb-6 shadow-xs">
              <ShoppingBag className="w-10 h-10 text-primary" />
            </div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent block">
              Order History Empty
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mt-1">
              No Orders Yet
            </h2>
            <p className="text-sm sm:text-base text-brandText-muted mt-3 max-w-md mx-auto leading-relaxed">
              Your next favourite piece is waiting to be discovered.
            </p>
            <div className="mt-8 flex justify-center">
              <Link to="/shop" className="btn-primary px-8 py-3.5 inline-flex items-center gap-2 shadow-soft">
                <span>Explore Furniture</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* ==================== CLOUD ORDERS LIST ==================== */}
        {!loading && orders.length > 0 && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-secondary-light/70 border border-secondary-dark/30 flex items-center justify-between gap-3 text-xs text-brandText">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent flex-shrink-0" />
                <span>
                  Showing {orders.length} {orders.length === 1 ? 'order' : 'orders'} synced to your account.
                </span>
              </div>
              <button
                type="button"
                onClick={loadOrders}
                className="text-[11px] font-semibold text-primary hover:text-accent inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="space-y-6">
              {orders.map((order) => renderOrderCard(order))}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </main>
  );
};
