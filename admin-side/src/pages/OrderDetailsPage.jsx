import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  MapPin,
  User,
  Package,
  Save,
  Truck,
} from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { StorefrontImage } from '../components/common/StorefrontImage';
import { useToast } from '../context/ToastContext';
import {
  getOrderWithItems,
  markCodOrderPaid,
  updateOrderStatus,
} from '../services/orderAdminService';
import { formatPrice, formatDateTime } from '../utils/formatters';
import {
  NEXT_FULFILLMENT_STEP,
  ORDER_STATUS_TRANSITIONS,
  validateCodPaymentConfirmation,
  validateOrderStatusUpdate,
} from '../utils/validators';

export const OrderDetailsPage = () => {
  const { customerUid, orderId } = useParams();
  const { addToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [nextOrderStatus, setNextOrderStatus] = useState('');
  const [confirmMode, setConfirmMode] = useState(null); // { type: 'fulfillment', targetStatus } | { type: 'cod-paid' }
  const [updating, setUpdating] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    setActionError(null);
    try {
      const data = await getOrderWithItems(orderId);
      if (!data) {
        setErrorObj({ status: 'not-found', message: `Order "${orderId}" was not found.` });
        setOrder(null);
      } else {
        setOrder(data);
        setNextOrderStatus(data.orderStatus || 'Pending');
      }
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, [customerUid, orderId]);

  useEffect(() => {
    document.title = `Order ${orderId} | AP Furniture Admin`;
    loadOrder();
  }, [loadOrder, orderId]);

  const allowedNextStatuses = order
    ? [order.orderStatus, ...(ORDER_STATUS_TRANSITIONS[order.orderStatus] || [])]
    : [];

  const nextFulfillmentStep = order ? NEXT_FULFILLMENT_STEP[order.orderStatus] || null : null;

  const hasStatusChange = Boolean(order && nextOrderStatus !== order.orderStatus);

  const statusValidationError = order
    ? validateOrderStatusUpdate(order, nextOrderStatus, order.paymentStatus || 'Pending')
    : null;

  const codPaymentError = order ? validateCodPaymentConfirmation(order) : null;

  const handleConfirmAction = async () => {
    if (!order || !confirmMode) return;
    setUpdating(true);
    setActionError(null);

    try {
      if (confirmMode.type === 'cod-paid') {
        const updated = await markCodOrderPaid(orderId);
        setOrder(updated);
        setNextOrderStatus(updated.orderStatus);
        setConfirmMode(null);
        addToast({
          title: 'COD Cash Received',
          message: `Payment status for ${orderId} marked as Paid (Cash on Delivery). Order status preserved at ${updated.orderStatus}.`,
          type: 'success',
        });
      } else {
        const targetStatus = confirmMode.targetStatus || nextOrderStatus;
        const updated = await updateOrderStatus(
          orderId,
          targetStatus,
          order.paymentStatus || 'Pending'
        );
        setOrder(updated);
        setNextOrderStatus(updated.orderStatus);
        setConfirmMode(null);
        addToast({
          title: 'Order Status Updated',
          message: `${orderId} updated to ${updated.orderStatus}.`,
          type: 'success',
        });
      }
    } catch (err) {
      const errorMsg = err?.message || 'Unable to save order update.';
      setConfirmMode(null);
      setActionError({
        status: err?.status || (err?.code === 'permission-denied' ? 'permission-denied' : 'error'),
        message: errorMsg,
      });
      addToast({
        title: confirmMode.type === 'cod-paid' ? 'COD Payment Update Failed' : 'Status Update Failed',
        message: errorMsg,
        type: 'error',
      });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout title={`Order ${orderId}`}>
      <div className="space-y-5 max-w-6xl">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244B3C] hover:text-[#B99A62]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Orders</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading order details & line items..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load order details"
            message={errorObj.message}
            onRetry={loadOrder}
          />
        ) : (
          order && (
            <>
              {/* Header Card */}
              <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#B99A62]">
                    Cash on Delivery Order
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-[#244B3C]">
                    {order.orderId}
                  </h2>
                  <p className="text-xs text-[#626262]">
                    Placed {formatDateTime(order.createdAt)} · Last Updated {formatDateTime(order.updatedAt)} · Customer UID:{' '}
                    <Link
                      to={`/customers/${encodeURIComponent(order.customerUid)}`}
                      className="font-mono text-[#244B3C] underline"
                    >
                      {order.customerUid}
                    </Link>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.orderStatus} />
                  <StatusBadge status={order.paymentStatus} />
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Line Items + Address */}
                <div className="lg:col-span-8 space-y-6">
                  <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                      <Package className="w-5 h-5 text-[#244B3C]" />
                      <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                        Order Item Snapshots ({order.items?.length || 0})
                      </h3>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {(order.items || []).map((item) => (
                        <div
                          key={item.itemId}
                          className="py-4 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            {item.image && (
                              <StorefrontImage
                                src={item.image}
                                alt={item.name}
                                wrapperClassName="w-14 h-14 rounded-xl bg-[#EAE4D8] flex-shrink-0 border border-gray-200/60"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-[#244B3C] truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#626262]">
                                {[item.selectedColor, item.selectedMaterial]
                                  .filter(Boolean)
                                  .join(' · ') || 'Standard Edition'}
                              </p>
                              <p className="text-[11px] font-mono text-[#8E8E8E]">
                                Qty {item.quantity} × {formatPrice(item.unitPrice)}
                                {item.sku ? ` · SKU: ${item.sku}` : ''}
                              </p>
                            </div>
                          </div>
                          <strong className="font-semibold text-sm text-[#244B3C] whitespace-nowrap">
                            {formatPrice(item.lineSubtotal)}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-gray-100 space-y-2 text-xs sm:text-sm">
                      <div className="flex justify-between text-[#626262]">
                        <span>Subtotal</span>
                        <span>{formatPrice(order.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-[#626262]">
                        <span>Delivery</span>
                        <span>{order.delivery}</span>
                      </div>
                      <div className="flex justify-between font-bold text-[#244B3C] text-base pt-2 border-t border-gray-100">
                        <span>Estimated Total (COD)</span>
                        <span>{formatPrice(order.estimatedTotal)}</span>
                      </div>
                    </div>
                  </section>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-3">
                      <div className="flex items-center gap-2 text-[#244B3C]">
                        <User className="w-4 h-4" />
                        <h3 className="font-serif text-base font-bold">Customer Snapshot</h3>
                      </div>
                      <div className="text-xs text-[#626262] space-y-1">
                        <p className="font-semibold text-[#252525]">
                          {order.customerName || order.customer?.fullName}
                        </p>
                        <p className="font-mono">{order.customerMobile || order.customer?.mobile}</p>
                        {(order.customerEmail || order.customer?.email) && (
                          <p>{order.customerEmail || order.customer?.email}</p>
                        )}
                      </div>
                    </section>

                    <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-3">
                      <div className="flex items-center gap-2 text-[#244B3C]">
                        <MapPin className="w-4 h-4" />
                        <h3 className="font-serif text-base font-bold">Delivery Address</h3>
                      </div>
                      <div className="text-xs text-[#626262] space-y-1 leading-relaxed">
                        <p>{order.address?.flatHouse}, {order.address?.streetArea}</p>
                        {order.address?.landmark && <p>Landmark: {order.address.landmark}</p>}
                        <p>
                          {order.address?.city}, {order.address?.state} – {order.address?.pinCode}
                        </p>
                        {order.address?.instructions && (
                          <p className="italic">Note: {order.address.instructions}</p>
                        )}
                      </div>
                    </section>
                  </div>
                </div>

                {/* Fulfillment & COD Payment Controls */}
                <div className="lg:col-span-4 space-y-6">
                  {actionError && (
                    <ErrorBanner
                      status={actionError.status}
                      title="Order Update Blocked"
                      message={actionError.message}
                    />
                  )}

                  {/* Fulfillment Status Progression */}
                  <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                      <Truck className="w-5 h-5 text-[#244B3C]" />
                      <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                        Update Fulfillment
                      </h3>
                    </div>

                    <div className="text-[11px] text-[#626262] bg-[#FAF9F6] border border-gray-200/70 rounded-2xl p-3 space-y-1">
                      <div className="flex justify-between">
                        <span>Workflow</span>
                        <span className="font-medium text-[#244B3C]">
                          Pending → Confirmed → Processing → Shipped → Delivered
                        </span>
                      </div>
                      {order.shippedAt && (
                        <div className="flex justify-between">
                          <span>Shipped At</span>
                          <span className="font-mono text-[#244B3C]">{formatDateTime(order.shippedAt)}</span>
                        </div>
                      )}
                      {order.deliveredAt && (
                        <div className="flex justify-between">
                          <span>Delivered At</span>
                          <span className="font-mono text-emerald-700 font-medium">{formatDateTime(order.deliveredAt)}</span>
                        </div>
                      )}
                    </div>

                    {nextFulfillmentStep && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => {
                          setActionError(null);
                          setConfirmMode({
                            type: 'fulfillment',
                            targetStatus: nextFulfillmentStep.nextStatus,
                          });
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>{nextFulfillmentStep.label}</span>
                      </button>
                    )}

                    <div className="space-y-3 pt-2 border-t border-gray-100">
                      <div>
                        <label
                          htmlFor="order-status-select"
                          className="block text-xs font-semibold text-[#244B3C] mb-1"
                        >
                          Order Status Transition
                        </label>
                        <select
                          id="order-status-select"
                          value={nextOrderStatus}
                          onChange={(e) => {
                            setActionError(null);
                            setNextOrderStatus(e.target.value);
                          }}
                          className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
                        >
                          {allowedNextStatuses.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      {statusValidationError && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                          {statusValidationError}
                        </p>
                      )}

                      <button
                        type="button"
                        disabled={!hasStatusChange || Boolean(statusValidationError) || updating}
                        onClick={() => {
                          setActionError(null);
                          setConfirmMode({
                            type: 'fulfillment',
                            targetStatus: nextOrderStatus,
                          });
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/80 border border-gray-200 text-[#244B3C] text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Status Update</span>
                      </button>
                    </div>
                  </section>

                  {/* Explicit COD Cash Payment Confirmation */}
                  <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-5 h-5 text-[#244B3C]" />
                        <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                          COD Cash Payment
                        </h3>
                      </div>
                      <StatusBadge status={order.paymentStatus} />
                    </div>

                    <div className="text-xs text-[#626262] space-y-1.5">
                      <div className="flex justify-between">
                        <span>Payment Method</span>
                        <strong className="text-[#244B3C]">{order.paymentMethod || 'COD'}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Amount Due</span>
                        <strong className="font-mono text-[#244B3C]">
                          {formatPrice(order.estimatedTotal)}
                        </strong>
                      </div>
                      {order.paidAt && (
                        <div className="flex justify-between">
                          <span>Paid At</span>
                          <span className="font-mono text-emerald-700 font-medium">
                            {formatDateTime(order.paidAt)}
                          </span>
                        </div>
                      )}
                    </div>

                    {order.paymentStatus === 'Paid' ? (
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-700" />
                        <span>Cash receipt has been confirmed (Paid).</span>
                      </div>
                    ) : (
                      <>
                        {codPaymentError && (
                          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                            {codPaymentError}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={Boolean(codPaymentError) || updating}
                          onClick={() => {
                            setActionError(null);
                            setConfirmMode({ type: 'cod-paid' });
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <Banknote className="w-4 h-4" />
                          <span>Mark Cash as Received / Mark as Paid</span>
                        </button>
                      </>
                    )}

                    <p className="text-[11px] text-[#626262] leading-relaxed">
                      Confirming cash receipt marks Payment Status as Paid without altering Order Status. Marking an order Delivered does not automatically mark it Paid.
                    </p>
                  </section>
                </div>
              </div>
            </>
          )
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmMode)}
        title={
          confirmMode?.type === 'cod-paid'
            ? 'Confirm COD Cash Receipt?'
            : 'Update Order Status?'
        }
        message={
          confirmMode?.type === 'cod-paid'
            ? `Mark COD payment for ${orderId} (${formatPrice(order?.estimatedTotal)}) as Paid? Order status will remain "${order?.orderStatus}", and this cash confirmation cannot be repeated.`
            : `Update order ${orderId} to "${confirmMode?.targetStatus}"? Payment status (${order?.paymentStatus}), historical items, prices, and addresses remain preserved.`
        }
        confirmLabel={confirmMode?.type === 'cod-paid' ? 'Confirm Cash Received' : 'Confirm Update'}
        busy={updating}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmMode(null)}
      />
    </AdminLayout>
  );
};
