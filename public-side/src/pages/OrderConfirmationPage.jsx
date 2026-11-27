import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShoppingBag,
  ArrowRight,
  Truck,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  Banknote,
  Calendar,
  PackageCheck,
  AlertCircle,
  Home,
  RefreshCw,
} from 'lucide-react';
import { getFirestoreOrderById } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/formatters';

export const OrderConfirmationPage = () => {
  const { orderId } = useParams();
  const { currentUser, loading: authLoading } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrder = useCallback(async () => {
    if (authLoading) return;
    if (!currentUser?.uid) {
      setOrder(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const fetched = await getFirestoreOrderById(currentUser.uid, orderId);
      setOrder(fetched);
    } catch (err) {
      setOrder(null);
      setError({
        code: err?.code || 'fetch-error',
        message:
          err?.message || 'Unable to load order confirmation right now.',
      });
    } finally {
      setLoading(false);
    }
  }, [authLoading, currentUser?.uid, orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (loading || authLoading) {
      document.title = 'Loading Order Confirmation | AP Furniture';
    } else if (order) {
      document.title = `Order Confirmed: ${order.orderId} | AP Furniture`;
    } else {
      document.title = 'Order Not Found | AP Furniture';
    }
  }, [order, loading, authLoading]);

  // Loading State
  if (loading || authLoading) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-md text-center px-4 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-secondary-light flex items-center justify-center text-primary animate-pulse shadow-soft">
            <PackageCheck className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-primary">
            Retrieving Your Order Confirmation
          </h1>
          <p className="text-sm text-brandText-muted">
            Verifying order <span className="font-mono font-semibold">{orderId}</span> from your account...
          </p>
        </div>
      </main>
    );
  }

  // Error State (Permission or Network)
  if (error) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-xl text-center px-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-red-50 flex items-center justify-center text-red-600 mb-6 shadow-soft">
            <AlertCircle className="w-10 h-10" />
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Order Verification
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
            Unable to Load Order
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
            {error.message}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadOrder}
              className="btn-primary w-full sm:w-auto px-8 py-3.5 inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <Link
              to="/my-orders"
              className="btn-secondary w-full sm:w-auto px-8 py-3.5 border border-gray-200"
            >
              View My Orders
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Missing or Unowned Order ID
  if (!order) {
    return (
      <main className="min-h-[70vh] bg-[#FAF9F6] py-16 flex items-center justify-center">
        <div className="container-custom max-w-xl text-center px-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-secondary-light flex items-center justify-center text-primary/70 mb-6 shadow-soft">
            <AlertCircle className="w-10 h-10 text-amber-600" />
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Order Verification
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
            Order Not Found
          </h1>
          <p className="text-brandText-muted text-sm sm:text-base mt-3 leading-relaxed">
            We could not locate an order matching ID <strong className="text-brandText font-mono">{orderId}</strong> under your signed-in account.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/my-orders" className="btn-primary w-full sm:w-auto px-8 py-3.5 inline-flex items-center justify-center gap-2">
              <PackageCheck className="w-4 h-4" />
              <span>View My Orders</span>
            </Link>
            <Link
              to="/shop"
              className="btn-secondary w-full sm:w-auto px-8 py-3.5 border border-gray-200 inline-flex items-center justify-center gap-2"
            >
              <span>Return to Shop</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const orderAddress = order.address || order.deliveryAddress || {};
  const deliveryLabel = order.delivery || order.deliveryStatus || 'Calculated at delivery';

  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-10 sm:py-16">
      <div className="container-custom max-w-4xl">
        {/* Success Banner */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/70 shadow-soft text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 mx-auto shadow-xs">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <span className="text-xs font-bold uppercase tracking-[0.25em] text-accent block">
            Order Confirmed
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary">
            Thank You for Your Order!
          </h1>
          <p className="text-sm sm:text-base text-brandText/85 max-w-xl mx-auto leading-relaxed">
            Your order has been placed successfully. You will pay in cash when your order is delivered.
          </p>

          {/* Key Order Badges */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
            <div className="bg-[#FAF9F6] border border-gray-200/80 px-4 py-2 rounded-2xl flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-primary" />
              <span className="text-brandText-muted">Order ID:</span>
              <strong className="font-mono text-primary font-bold">{order.orderId}</strong>
            </div>

            <div className="bg-[#FAF9F6] border border-gray-200/80 px-4 py-2 rounded-2xl flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-brandText-muted">Placed:</span>
              <strong className="text-brandText font-semibold">{formattedDate}</strong>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-2xl flex items-center gap-2 text-emerald-800">
              <Banknote className="w-4 h-4 text-emerald-600" />
              <span>Payment: <strong>Cash on Delivery ({order.paymentStatus || 'Pending'})</strong></span>
            </div>
          </div>
        </div>

        {/* Order Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          {/* Customer & Delivery Summary Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/70 shadow-soft space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <MapPin className="w-5 h-5 text-primary" />
              <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                Delivery Details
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
                  Contact Number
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

          {/* Payment & Logistics Callout Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/70 shadow-soft space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <Banknote className="w-5 h-5 text-primary" />
                <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                  Payment & Delivery Status
                </h2>
              </div>

              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brandText-muted">Payment Method</span>
                  <span className="font-bold text-primary">Cash on Delivery</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brandText-muted">Payment Status</span>
                  <span className="font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md">
                    {order.paymentStatus || 'Pending'} (Pay on Delivery)
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brandText-muted">Order Status</span>
                  <span className="font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                    {order.orderStatus || 'Pending'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-brandText-muted pt-1">
                <div className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>
                    Our White Glove logistics coordinator will call you at <strong>+91 {order.customer?.mobile}</strong> prior to dispatch to schedule room placement.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>
                    10-Year Framework Warranty certificate included with physical unboxing.
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 text-[11px] text-brandText-muted">
              Order saved securely in your AP Furniture Cloud account.
            </div>
          </div>
        </div>

        {/* Ordered Items Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/70 shadow-soft mt-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-primary" />
              <h2 className="font-serif text-xl font-bold text-primary">
                Ordered Creations ({(order.items || []).reduce((acc, item) => acc + item.quantity, 0)})
              </h2>
            </div>
            <span className="text-xs font-semibold text-brandText-muted font-mono">
              Ref: {order.orderId}
            </span>
          </div>

          <div className="divide-y divide-gray-100">
            {(order.items || []).map((item) => (
              <div key={item.cartLineId || item.id} className="py-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => {
                      e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                    }}
                    className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-2xl bg-gray-50 flex-shrink-0 border border-gray-100"
                  />
                  <div>
                    <h3 className="font-serif text-base font-bold text-brandText">
                      {item.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-brandText-muted mt-1">
                      {item.selectedColor && (
                        <span className="bg-secondary-light/70 text-brandText font-medium px-2 py-0.5 rounded-md text-[11px]">
                          {item.selectedColor}
                        </span>
                      )}
                      {item.selectedMaterial && (
                        <span className="bg-gray-100 text-brandText font-medium px-2 py-0.5 rounded-md text-[11px]">
                          {item.selectedMaterial}
                        </span>
                      )}
                      {item.sku && (
                        <span className="font-mono text-[11px] text-gray-400">
                          SKU: {item.sku}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right self-end sm:self-auto">
                  <div className="text-base font-bold text-primary">
                    {formatPrice(item.lineSubtotal)}
                  </div>
                  <div className="text-xs text-brandText-muted mt-0.5">
                    {item.quantity} × {formatPrice(item.unitPrice)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Total Breakdown */}
          <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-gray-100 space-y-2.5 text-sm">
            <div className="flex justify-between text-brandText-muted">
              <span>Subtotal</span>
              <span className="font-semibold text-brandText">{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-brandText-muted text-xs">
              <span>White Glove Delivery</span>
              {deliveryLabel === 'FREE' ? (
                <span className="font-bold text-emerald-700">FREE</span>
              ) : (
                <span className="font-medium bg-gray-100 text-brandText-muted px-2 py-0.5 rounded-md">
                  {deliveryLabel}
                </span>
              )}
            </div>
            <div className="flex justify-between text-base sm:text-lg font-bold text-primary pt-2 border-t border-gray-200">
              <span>Total Payable upon Delivery</span>
              <span>{formatPrice(order.estimatedTotal)}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <Link
            to="/my-orders"
            className="w-full sm:w-auto btn-primary py-3.5 px-8 flex items-center justify-center gap-2 text-sm font-semibold shadow-soft"
          >
            <PackageCheck className="w-4 h-4" />
            <span>View My Orders</span>
          </Link>
          <Link
            to="/shop"
            className="w-full sm:w-auto btn-secondary py-3.5 px-8 flex items-center justify-center gap-2 text-sm font-semibold border border-gray-200"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto btn-secondary py-3.5 px-6 flex items-center justify-center gap-2 text-sm font-semibold border border-gray-200"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
};
