import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  Archive,
  Layers,
  ShoppingBag,
  Users,
  Clock,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Banknote,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { AdminStatCard } from '../components/common/AdminStatCard';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  fetchDashboardOverview,
  ORDER_STATUS_KEYS,
  RECENT_ORDERS_LIMIT,
} from '../services/dashboardService';
import { formatPrice, formatDateTime } from '../utils/formatters';

const getMetricSubtext = (metric, readyText) => {
  if (!metric) return 'Metric unavailable.';
  if (metric.status === 'ready') return readyText;
  if (metric.status === 'permission-denied') {
    return 'Permission denied by Firestore rules.';
  }
  return metric.error || 'Unable to load metric from Firestore.';
};

export const DashboardPage = () => {
  const { adminUser, adminProfile } = useAdminAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);

    try {
      const data = await fetchDashboardOverview();
      setOverview(data);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load dashboard metrics from Firestore.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Dashboard | AP Furniture Admin';
    loadOverview(false);
  }, [loadOverview]);

  const adminName =
    adminProfile?.displayName || adminUser?.displayName || 'Administrator';

  const statusList = overview
    ? [
        overview.products?.status,
        overview.productsVisible?.status,
        overview.productsArchived?.status,
        overview.categories?.status,
        overview.categoriesVisible?.status,
        overview.customers?.status,
        overview.ordersTotal?.status,
        overview.placedCodValue?.status,
        overview.messagesTotal?.status,
        overview.messagesNew?.status,
        overview.messagesInProgress?.status,
        overview.messagesResponded?.status,
        overview.recentOrders?.status,
        ...Object.values(overview.statusBreakdown || {}).map((s) => s?.status),
      ]
    : [];

  const hasPermissionRestriction = statusList.includes('permission-denied');

  const recentOrdersMetric = overview?.recentOrders;
  const recentOrdersReady = recentOrdersMetric?.status === 'ready';
  const recentOrdersList = recentOrdersReady ? recentOrdersMetric.data.items : [];

  return (
    <AdminLayout title="Dashboard Overview">
      <div className="space-y-4 sm:space-y-5">
        {/* Compact Header Strip */}
        <section className="bg-white rounded-2xl px-5 py-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#B99A62]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#244B3C]" />
              <span>Store Operations Overview</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 mt-0.5">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C]">
                Welcome back, {adminName}
              </h2>
              {overview?.fetchedAt && (
                <span className="text-[11px] text-[#626262]">
                  Synced {formatDateTime(overview.fetchedAt)}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadOverview(true)}
            disabled={loading || refreshing}
            className="px-3.5 py-2 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shadow-soft disabled:opacity-60 self-start sm:self-center flex-shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Overview'}</span>
          </button>
        </section>

        {!loading && hasPermissionRestriction && (
          <ErrorBanner
            status="permission-denied"
            title="Firestore security rules restrict access to one or more metrics"
            message="Verify your active admin profile and published firestore.rules in Firebase project furniture-website-62d5b."
          />
        )}

        {!loading && loadError && (
          <ErrorBanner
            status="error"
            title="Unable to load dashboard overview"
            message={loadError}
            onRetry={() => loadOverview(true)}
          />
        )}

        {loading ? (
          <LoadingState />
        ) : (
          overview && (
            <>
              {/* Compact KPI Grid: 8 Reliable Server Metrics */}
              <section aria-label="Store Summary Statistics">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                  <AdminStatCard
                    title="Total Orders"
                    icon={ShoppingBag}
                    tone="accent"
                    to="/orders"
                    status={overview.ordersTotal.status}
                    value={overview.ordersTotal.data?.count}
                    subtext={getMetricSubtext(
                      overview.ordersTotal,
                      'Top-level COD orders recorded in Firestore.'
                    )}
                  />

                  <AdminStatCard
                    title="Pending Orders"
                    icon={Clock}
                    tone="amber"
                    to="/orders?status=Pending"
                    status={overview.pendingOrders.status}
                    value={overview.pendingOrders.data?.count}
                    subtext={getMetricSubtext(
                      overview.pendingOrders,
                      'Awaiting confirmation or dispatch.'
                    )}
                  />

                  <AdminStatCard
                    title="Delivered Orders"
                    icon={CheckCircle2}
                    tone="emerald"
                    to="/orders?status=Delivered"
                    status={overview.deliveredOrders.status}
                    value={overview.deliveredOrders.data?.count}
                    subtext={getMetricSubtext(
                      overview.deliveredOrders,
                      'Completed White Glove deliveries.'
                    )}
                  />

                  <AdminStatCard
                    title="Placed COD Order Value"
                    icon={Banknote}
                    tone="primary"
                    to="/orders"
                    status={overview.placedCodValue.status}
                    value={
                      overview.placedCodValue.status === 'ready'
                        ? formatPrice(overview.placedCodValue.data?.value)
                        : null
                    }
                    subtext={getMetricSubtext(
                      overview.placedCodValue,
                      'Gross estimatedTotal across placed COD orders.'
                    )}
                  />

                  <AdminStatCard
                    title="Visible Products"
                    icon={Armchair}
                    tone="primary"
                    to="/products"
                    status={overview.productsVisible.status}
                    value={overview.productsVisible.data?.count}
                    subtext={getMetricSubtext(
                      overview.productsVisible,
                      overview.products.status === 'ready'
                        ? `${overview.products.data.count} total in catalog`
                        : 'Live visible products in storefront.'
                    )}
                  />

                  <AdminStatCard
                    title="Archived Products"
                    icon={Archive}
                    tone="amber"
                    to="/products?availability=archived"
                    status={overview.productsArchived.status}
                    value={overview.productsArchived.data?.count}
                    subtext={getMetricSubtext(
                      overview.productsArchived,
                      'Hidden from storefront while preserving orders.'
                    )}
                  />

                  <AdminStatCard
                    title="Visible Categories"
                    icon={Layers}
                    tone="accent"
                    to="/categories"
                    status={overview.categoriesVisible.status}
                    value={overview.categoriesVisible.data?.count}
                    subtext={getMetricSubtext(
                      overview.categoriesVisible,
                      overview.categories.status === 'ready'
                        ? `${overview.categories.data.count} total categories (${Math.max(
                            0,
                            overview.categories.data.count - overview.categoriesVisible.data.count
                          )} hidden)`
                        : 'Active storefront categories.'
                    )}
                  />

                  <AdminStatCard
                    title="Total Customers"
                    icon={Users}
                    tone="primary"
                    to="/customers"
                    status={overview.customers.status}
                    value={overview.customers.data?.count}
                    subtext={getMetricSubtext(
                      overview.customers,
                      'Registered AP Furniture accounts.'
                    )}
                  />
                </div>
              </section>

              {/* Compact Customer Inquiries Metrics Strip */}
              <section
                aria-label="Customer Messages Summary"
                className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#244B3C]" />
                    <h3 className="font-serif text-base font-bold text-[#244B3C]">
                      Customer Messages Overview
                    </h3>
                  </div>
                  <Link
                    to="/messages"
                    className="text-xs font-semibold text-[#244B3C] hover:text-[#B99A62] inline-flex items-center gap-1"
                  >
                    <span>Open Inbox</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      label: 'Total Messages',
                      metric: overview.messagesTotal,
                      to: '/messages',
                      tone: 'text-[#244B3C]',
                    },
                    {
                      label: 'New Messages',
                      metric: overview.messagesNew,
                      to: '/messages?status=New',
                      tone: 'text-emerald-700',
                    },
                    {
                      label: 'In Progress Messages',
                      metric: overview.messagesInProgress,
                      to: `/messages?status=${encodeURIComponent('In Progress')}`,
                      tone: 'text-indigo-700',
                    },
                    {
                      label: 'Responded Messages',
                      metric: overview.messagesResponded,
                      to: '/messages?status=Responded',
                      tone: 'text-sky-700',
                    },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="p-3 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/60 border border-gray-200/70 transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-[#626262]">{item.label}</span>
                      {item.metric?.status === 'ready' ? (
                        <strong className={`font-serif text-xl font-bold ${item.tone}`}>
                          {item.metric.data?.count}
                        </strong>
                      ) : (
                        <span className="text-[11px] font-semibold text-amber-800">
                          Unavailable
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </section>

              {/* Main Content Split: Recent Orders + Status Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
                {/* Recent Orders */}
                <section className="lg:col-span-8 bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-4">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-gray-100">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                        Recent COD Orders (Latest {RECENT_ORDERS_LIMIT})
                      </h3>
                      <p className="text-[11px] text-[#626262]">
                        Ordered newest first by placement time
                      </p>
                    </div>
                    <Link
                      to="/orders"
                      className="text-xs font-semibold text-[#244B3C] hover:text-[#B99A62] inline-flex items-center gap-1 flex-shrink-0"
                    >
                      <span>View All Orders</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {recentOrdersMetric?.status === 'permission-denied' ? (
                    <EmptyState
                      icon={ShoppingBag}
                      title="Recent Orders Restricted"
                      description="Active administrator read permission on orders is required in firestore.rules."
                    />
                  ) : !recentOrdersReady ? (
                    <EmptyState
                      icon={ShoppingBag}
                      title="Recent Orders Unavailable"
                      description={
                        recentOrdersMetric?.error ||
                        'Unable to load recent orders right now.'
                      }
                    />
                  ) : recentOrdersList.length === 0 ? (
                    <EmptyState
                      icon={ShoppingBag}
                      title="No Orders Placed Yet"
                      description="Customer Cash on Delivery orders will appear here automatically."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-[#626262]">
                            <th className="py-2.5 pr-3 font-bold">Order ID</th>
                            <th className="py-2.5 pr-3 font-bold">Customer</th>
                            <th className="py-2.5 pr-3 font-bold">Date</th>
                            <th className="py-2.5 pr-3 font-bold">Amount</th>
                            <th className="py-2.5 pr-3 font-bold">Payment</th>
                            <th className="py-2.5 font-bold">Fulfillment</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {recentOrdersList.map((order) => (
                            <tr key={order.orderId} className="hover:bg-[#FAF9F6]/80">
                              <td className="py-3 pr-3 font-mono text-xs font-semibold whitespace-nowrap">
                                <Link
                                  to={`/orders/${encodeURIComponent(order.orderId)}`}
                                  className="text-[#244B3C] hover:text-[#B99A62] underline decoration-[#B99A62]/40 underline-offset-4"
                                >
                                  {order.orderId}
                                </Link>
                              </td>
                              <td className="py-3 pr-3 text-[#252525] font-medium">
                                {order.customerName}
                              </td>
                              <td className="py-3 pr-3 text-xs text-[#626262] whitespace-nowrap">
                                {formatDateTime(order.createdAt)}
                              </td>
                              <td className="py-3 pr-3 font-semibold text-[#244B3C] whitespace-nowrap">
                                {formatPrice(order.subtotal)}
                              </td>
                              <td className="py-3 pr-3">
                                <StatusBadge status={order.paymentStatus} />
                              </td>
                              <td className="py-3">
                                <StatusBadge status={order.orderStatus} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Order Status Breakdown + Quick Links */}
                <div className="lg:col-span-4 space-y-4">
                  <section className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-3">
                    <h3 className="font-serif text-base font-bold text-[#244B3C] pb-2.5 border-b border-gray-100">
                      Order Status Overview
                    </h3>

                    <div className="space-y-1.5">
                      {ORDER_STATUS_KEYS.map((statusLabel) => {
                        const statusMetric = overview.statusBreakdown?.[statusLabel];
                        const isReady = statusMetric?.status === 'ready';
                        return (
                          <Link
                            key={statusLabel}
                            to={`/orders?status=${encodeURIComponent(statusLabel)}`}
                            className="flex items-center justify-between text-xs py-1.5 px-2 rounded-xl hover:bg-[#FAF9F6] transition-colors"
                          >
                            <StatusBadge status={statusLabel} />
                            {isReady ? (
                              <strong className="font-mono text-sm text-[#244B3C]">
                                {statusMetric.data.count}
                              </strong>
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-800">
                                Unavailable
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </section>

                  <section className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-3">
                    <h3 className="font-serif text-base font-bold text-[#244B3C] pb-2.5 border-b border-gray-100">
                      Quick Navigation
                    </h3>
                    <div className="space-y-1.5">
                      {[
                        { label: 'Products Catalog', to: '/products', tag: 'Manage' },
                        { label: 'Categories Setup', to: '/categories', tag: 'Manage' },
                        { label: 'Order Fulfillment', to: '/orders', tag: 'COD Orders' },
                        { label: 'Customer Messages', to: '/messages', tag: 'Inbox' },
                        { label: 'Customer Directory', to: '/customers', tag: 'Read-Only' },
                        { label: 'Storefront Settings', to: '/settings', tag: 'Config' },
                      ].map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/60 border border-gray-200/70 text-xs font-semibold text-[#244B3C] transition-colors"
                        >
                          <span>{link.label}</span>
                          <span className="text-[10px] uppercase tracking-wider text-[#B99A62]">
                            {link.tag}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </>
          )
        )}
      </div>
    </AdminLayout>
  );
};
