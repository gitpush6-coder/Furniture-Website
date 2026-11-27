import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  PackageCheck,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Banknote,
  RotateCcw,
  Truck,
  ShieldCheck,
  AlertCircle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { getFirestoreOrderById } from '../services/orderService';
import { OrderTrackingTimeline } from '../components/orders/OrderTrackingTimeline';
import { OrderStatusBadge } from '../components/orders/OrderStatusBadge';
import { formatPrice } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { usePwa } from '../context/PwaContext';
import { OfflineConnectionCard } from '../components/pwa/OfflineConnectionCard';
import { reorderItems } from '../utils/reorderHelper';

export const OrderDetailsPage = () => {
  const { orderId } = useParams();
  const { addToCart, setIsCartOpen } = useCart();
  const { addToast } = useToast();
  const { currentUser, loading: authLoading } = useAuth();
  const { getProductById } = useCatalog();
  const { isOnline } = usePwa();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrderDetails = useCallback(async () => {
    if (authLoading) return;
    if (!currentUser?.uid || navigator.onLine === false) {
      setOrder(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const cloudOrder = await getFirestoreOrderById(currentUser.uid, orderId);
      setOrder(cloudOrder || null);
    } catch (err) {
      setOrder(null);
      setError({
        code: err?.code || 'fetch-error',
        message:
          err?.message || 'Unable to load order details from Cloud Firestore.',
      });
    } finally {
      setLoading(false);
    }
  }, [authLoading, currentUser?.uid, orderId]);

  useEffect(() => {
    if (isOnline) {
      loadOrderDetails();
    } else {
      setOrder(null);
      setLoading(false);
    }
  }, [loadOrderDetails, isOnline]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadOrderDetails();
    };
    window.addEventListener('focus', loadOrderDetails);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', loadOrderDetails);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadOrderDetails]);

  useEffect(() => {
    if (loading || authLoading) {
      document.title = 'Loading Order Details | AP Furniture';
    } else if (order) {
      document.title = `Order Details: ${order.orderId} | AP Furniture`;
    } else {
      document.title = 'Order Not Found | AP Furniture';
    }
  }, [order, loading, authLoading]);

  // ==================== OFFLINE GUARD ====================
  if (!isOnline) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-14 flex items-center justify-center">
        <div className="container-custom px-4">
          <OfflineConnectionCard
            title="Connect to View Order Details"
            message="Order tracking timelines, shipped/delivered timestamps, and COD payment status are retrieved live from Cloud Firestore and are unavailable offline."
            onRetry={loadOrderDetails}
            backTo="/my-orders"
            backLabel="Back to My Orders"
          />
        </div>
      </main>
    );
  }

  // ==================== LOADING STATE ====================
  if (loading || authLoading) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-md text-center px-4 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-secondary-light flex items-center justify-center text-primary animate-pulse shadow-soft">
            <PackageCheck className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-primary">
            Loading Order Details
          </h1>
          <p className="text-sm text-brandText-muted">
            Retrieving order <span className="font-mono font-semibold">{orderId}</span>...
          </p>
        </div>
      </main>
    );
  }

  // ==================== PERMISSION DENIED / ERROR STATE ====================
  if (error) {
    const isPermissionDenied = error.code === 'permission-denied';
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-xl text-center px-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-red-50 flex items-center justify-center text-red-600 mb-6 shadow-soft">
            {isPermissionDenied ? (
              <Lock className="w-10 h-10" />
            ) : (
              <AlertCircle className="w-10 h-10" />
            )}
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            {isPermissionDenied ? 'Access Restricted' : 'Order Retrieval Error'}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
            {isPermissionDenied ? 'Permission Denied' : 'Unable to Load Order'}
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
            {error.message}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            {!isPermissionDenied && (
              <button
                type="button"
                onClick={loadOrderDetails}
                className="btn-primary w-full sm:w-auto px-8 py-3.5 inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            )}
            <Link
              to="/my-orders"
              className="btn-secondary w-full sm:w-auto px-8 py-3.5 border border-gray-200 inline-flex items-center justify-center gap-2"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Back to My Orders</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ==================== INVALID / MISSING ORDER STATE ====================
  if (!order) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-xl text-center px-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-secondary-light flex items-center justify-center text-primary/70 mb-6 shadow-soft">
            <AlertCircle className="w-10 h-10 text-amber-600" />
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Order Reference Check
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
            Order Not Found
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
            We could not find an order matching reference{' '}
            <strong className="text-brandText font-mono">{orderId}</strong> under your account.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/my-orders"
              className="btn-primary w-full sm:w-auto px-8 py-3.5 inline-flex items-center justify-center gap-2"
            >
              <PackageCheck className="w-4 h-4" />
              <span>View All Saved Orders</span>
            </Link>
            <Link
              to="/shop"
              className="btn-secondary w-full sm:w-auto px-8 py-3.5 border border-gray-200 inline-flex items-center justify-center gap-2"
            >
              <span>Explore Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const orderAddress = order.address || order.deliveryAddress || {};
  const deliveryLabel = order.delivery || order.deliveryStatus || 'Calculated at delivery';

  const formattedDateTime = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Recently placed';

  const totalQuantity = (order.items || []).reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  );

  const handleReorderAll = () => {
    reorderItems(order.items, {
      addToCart,
      addToast,
      setIsCartOpen,
      getCatalogProduct: getProductById,
    });
  };

  const handleReorderSingleItem = (item) => {
    reorderItems([item], {
      addToCart,
      addToast,
      setIsCartOpen,
      getCatalogProduct: getProductById,
    });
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
          <Link to="/my-orders" className="hover:text-primary transition-colors">
            My Orders
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-brandText font-medium font-mono">{order.orderId}</span>
        </nav>

        {/* Page Header with Actions */}
        <div className="border-b border-gray-200/60 pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                Order Tracking & Invoice
              </span>
              <OrderStatusBadge status={order.orderStatus} />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
              Order {order.orderId}
            </h1>
            <p className="text-brandText-muted text-xs sm:text-sm mt-1.5 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              <span>Placed on {formattedDateTime}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <button
              onClick={handleReorderAll}
              className="btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2 shadow-soft"
              title="Add all available items to shopping bag"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reorder All Items</span>
            </button>
            <Link
              to="/my-orders"
              className="btn-secondary px-4 py-2.5 text-xs font-semibold border border-gray-200 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My Orders</span>
            </Link>
          </div>
        </div>

        {/* ==================== TRACKING TIMELINE ==================== */}
        <div className="mb-8">
          <OrderTrackingTimeline
            orderStatus={order.orderStatus}
            createdAt={order.createdAt}
            updatedAt={order.updatedAt}
            shippedAt={order.shippedAt}
            deliveredAt={order.deliveredAt}
          />
        </div>

        {/* ==================== DETAILS GRID ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Ordered Items & Price Summary */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/70 shadow-soft space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="w-5 h-5 text-primary" />
                  <h2 className="font-serif text-xl font-bold text-primary">
                    Ordered Pieces ({totalQuantity})
                  </h2>
                </div>
                <span className="text-xs font-mono text-brandText-muted">
                  Ref: {order.orderId}
                </span>
              </div>

              {/* Items List */}
              <div className="divide-y divide-gray-100">
                {(order.items || []).map((item) => {
                  const lineSubtotal =
                    item.lineSubtotal || (item.unitPrice || item.price) * (item.quantity || 1);
                  const unitPrice = item.unitPrice || item.price;

                  return (
                    <div
                      key={item.cartLineId || item.id}
                      className="py-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <Link
                          to={`/product/${item.productId || item.id}`}
                          className="w-20 h-20 rounded-2xl bg-gray-50 flex-shrink-0 overflow-hidden border border-gray-100 group"
                        >
                          <img
                            src={item.image || '/images/products/ap-101-sofa-primary.jpg'}
                            alt={item.name}
                            onError={(e) => {
                              e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </Link>

                        <div className="space-y-1 min-w-0">
                          <Link
                            to={`/product/${item.productId || item.id}`}
                            className="font-serif text-base font-bold text-brandText hover:text-primary transition-colors block truncate"
                          >
                            {item.name}
                          </Link>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {item.selectedColor && (
                              <span className="bg-secondary-light text-brandText font-medium px-2 py-0.5 rounded-md text-[11px]">
                                Colour: {item.selectedColor}
                              </span>
                            )}
                            {item.selectedMaterial && (
                              <span className="bg-gray-100 text-brandText font-medium px-2 py-0.5 rounded-md text-[11px]">
                                Material: {item.selectedMaterial}
                              </span>
                            )}
                            {item.sku && (
                              <span className="font-mono text-[11px] text-gray-400">
                                SKU: {item.sku}
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-brandText-muted">
                            Quantity: <strong>{item.quantity}</strong> × {formatPrice(unitPrice)}
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-gray-100 gap-2">
                        <div className="text-right">
                          <span className="text-base font-bold text-primary block font-serif">
                            {formatPrice(lineSubtotal)}
                          </span>
                        </div>
                        <button
                          onClick={() => handleReorderSingleItem(item)}
                          className="text-xs font-semibold text-primary hover:text-accent inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-secondary-light transition-colors"
                          title="Add this item to shopping bag"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Buy Again</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Price Breakdown */}
              <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-gray-100 space-y-3 text-sm">
                <div className="flex justify-between text-brandText-muted">
                  <span>Subtotal</span>
                  <span className="font-semibold text-brandText">{formatPrice(order.subtotal)}</span>
                </div>

                <div className="flex justify-between items-center text-xs text-brandText-muted">
                  <span>White Glove Delivery</span>
                  {deliveryLabel === 'FREE' ? (
                    <span className="font-bold text-emerald-700">FREE</span>
                  ) : (
                    <span className="font-medium bg-gray-100 text-brandText-muted px-2 py-0.5 rounded-md">
                      {deliveryLabel}
                    </span>
                  )}
                </div>

                <div className="flex justify-between text-base sm:text-lg font-bold text-primary pt-3 border-t border-gray-200">
                  <span>Total Payable (Cash on Delivery)</span>
                  <span>{formatPrice(order.estimatedTotal || order.subtotal)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Customer & Delivery Information Cards */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-6">
            {/* Delivery Address Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/70 shadow-soft space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <MapPin className="w-5 h-5 text-primary" />
                <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                  Delivery Address
                </h2>
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <span className="text-brandText-muted uppercase tracking-wider text-[11px] block font-semibold">
                    Recipient
                  </span>
                  <p className="font-bold text-brandText mt-0.5">
                    {order.customer?.fullName}
                  </p>
                </div>

                <div>
                  <span className="text-brandText-muted uppercase tracking-wider text-[11px] block font-semibold">
                    Phone Number
                  </span>
                  <p className="font-medium text-brandText mt-0.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-primary" />
                    <span>+91 {order.customer?.mobile}</span>
                  </p>
                </div>

                {order.customer?.email && (
                  <div>
                    <span className="text-brandText-muted uppercase tracking-wider text-[11px] block font-semibold">
                      Email Confirmation
                    </span>
                    <p className="font-medium text-brandText mt-0.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-primary" />
                      <span>{order.customer.email}</span>
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-gray-100">
                  <span className="text-brandText-muted uppercase tracking-wider text-[11px] block font-semibold">
                    Shipping Address
                  </span>
                  <p className="text-brandText leading-relaxed mt-1">
                    {orderAddress.flatHouse}, {orderAddress.streetArea}
                    {orderAddress.landmark && (
                      <span className="block text-brandText-muted text-xs">
                        Landmark: {orderAddress.landmark}
                      </span>
                    )}
                    <span className="block font-medium">
                      {orderAddress.city}, {orderAddress.state} - {orderAddress.pinCode}
                    </span>
                  </p>
                </div>

                {orderAddress.instructions && (
                  <div className="p-3 bg-secondary-light/60 rounded-xl text-xs text-brandText">
                    <strong>Instructions:</strong> {orderAddress.instructions}
                  </div>
                )}
              </div>
            </div>

            {/* Payment & Logistics Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/70 shadow-soft space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <Banknote className="w-5 h-5 text-primary" />
                <h2 className="font-serif text-lg font-bold text-primary">
                  Payment & Verification
                </h2>
              </div>

              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brandText-muted">Payment Method</span>
                  <span className="font-bold text-primary">
                    {order.paymentMethod === 'COD' ? 'Cash on Delivery' : order.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brandText-muted">Payment Status</span>
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-md ${
                      order.paymentStatus === 'Paid'
                        ? 'text-emerald-800 bg-emerald-50 border border-emerald-200'
                        : order.paymentStatus === 'Cancelled' || order.paymentStatus === 'Refunded'
                          ? 'text-rose-800 bg-rose-50 border border-rose-200'
                          : 'text-amber-800 bg-amber-50'
                    }`}
                  >
                    {order.paymentStatus || 'Pending'}
                  </span>
                </div>
                {order.paidAt && (
                  <div className="flex items-center justify-between text-[11px] text-brandText-muted">
                    <span>Cash Received</span>
                    <span className="font-mono text-emerald-800 font-medium">
                      {new Date(order.paidAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brandText-muted">Order Status</span>
                  <OrderStatusBadge status={order.orderStatus} size="small" />
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-brandText-muted pt-1">
                <div className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>
                    White Glove delivery coordinators verify room dimensions prior to arrival.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>
                    10-Year Framework Warranty certificate included with physical unboxing.
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 text-[11px] text-brandText-muted">
                Order stored securely in your AP Furniture Cloud account.
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
