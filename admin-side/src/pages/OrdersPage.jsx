import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShoppingBag, Search, Banknote, RefreshCw, ArrowRight } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { useDebounce } from '../hooks/useDebounce';
import { usePagination } from '../hooks/usePagination';
import { listAllOrders } from '../services/orderAdminService';
import { formatPrice, formatDateTime, toTimestampMs } from '../utils/formatters';
import { VALID_ORDER_STATUSES, VALID_PAYMENT_STATUSES } from '../utils/validators';

export const OrdersPage = () => {
  const [searchParams] = useSearchParams();
  const initialStatusParam = searchParams.get('status');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 200);
  const [statusFilter, setStatusFilter] = useState(
    initialStatusParam && VALID_ORDER_STATUSES.includes(initialStatusParam)
      ? initialStatusParam
      : 'all'
  );
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    if (initialStatusParam && VALID_ORDER_STATUSES.includes(initialStatusParam)) {
      setStatusFilter(initialStatusParam);
    }
  }, [initialStatusParam]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    try {
      const data = await listAllOrders();
      setOrders(data);
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Orders | AP Furniture Admin';
    loadOrders();
  }, [loadOrders]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    return orders.filter((o) => {
      const matchesSearch =
        !q ||
        String(o.orderId || '').toLowerCase().includes(q) ||
        String(o.customerName || o.customer?.fullName || '').toLowerCase().includes(q) ||
        String(o.customerMobile || o.customer?.mobile || '').toLowerCase().includes(q) ||
        String(o.customerEmail || o.customer?.email || '').toLowerCase().includes(q) ||
        String(o.customerUid || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || o.orderStatus === statusFilter;
      const matchesPayment = paymentFilter === 'all' || o.paymentStatus === paymentFilter;

      const createdMs = toTimestampMs(o.createdAt);
      const matchesFrom = fromMs === null || (createdMs > 0 && createdMs >= fromMs);
      const matchesTo = toMs === null || (createdMs > 0 && createdMs <= toMs);

      return matchesSearch && matchesStatus && matchesPayment && matchesFrom && matchesTo;
    });
  }, [orders, debouncedSearch, statusFilter, paymentFilter, dateFrom, dateTo]);

  const { page, setPage, pageSize, totalItems, totalPages, paginatedItems, resetPage } =
    usePagination(filtered, 10);

  useEffect(() => {
    resetPage();
  }, [debouncedSearch, statusFilter, paymentFilter, dateFrom, dateTo]);

  const filteredTotalValue = useMemo(
    () => filtered.reduce((acc, o) => acc + Number(o.estimatedTotal || 0), 0),
    [filtered]
  );

  const resetFilters = () => {
    setSearchInput('');
    setStatusFilter('all');
    setPaymentFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <AdminLayout title="Orders Management">
      <div className="space-y-4 sm:space-y-5">
        <div className="bg-white rounded-2xl px-5 py-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C]">
              Customer COD Orders ({orders.length})
            </h2>
            <p className="text-xs text-[#626262] mt-0.5">
              Track customer COD orders, filter by fulfillment or payment state, and manage shipping &amp; cash confirmation.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/70 border border-gray-200 text-xs font-semibold text-[#244B3C] inline-flex items-center gap-1.5 self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200/80 shadow-soft grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-4">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search order ID, customer name, mobile..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by order status"
            className="md:col-span-2 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
          >
            <option value="all">All Order Status</option>
            {VALID_ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filter by payment status"
            className="md:col-span-2 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
          >
            <option value="all">All Payment Status</option>
            {VALID_PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="md:col-span-2 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="md:col-span-2 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs"
          />
        </div>

        {loading ? (
          <LoadingState message="Loading customer orders..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load orders"
            message={errorObj.message}
            onRetry={loadOrders}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No Orders Found"
            description="No customer orders matched the current search or filters."
            action={
              orders.length > 0 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-semibold"
                >
                  Reset Filters
                </button>
              ) : null
            }
          />
        ) : (
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#626262] pb-2 border-b border-gray-100">
              <span>
                Showing <strong className="text-[#244B3C]">{filtered.length}</strong> of {orders.length} order(s)
              </span>
              <span>
                Filtered COD Order Value:{' '}
                <strong className="text-[#244B3C] font-mono">{formatPrice(filteredTotalValue)}</strong>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-[#626262]">
                    <th className="py-3 pr-4 font-bold">Order ID</th>
                    <th className="py-3 pr-4 font-bold">Customer</th>
                    <th className="py-3 pr-4 font-bold">Date</th>
                    <th className="py-3 pr-4 font-bold">Total (COD)</th>
                    <th className="py-3 pr-4 font-bold">Payment</th>
                    <th className="py-3 pr-4 font-bold">Order Status</th>
                    <th className="py-3 text-right font-bold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedItems.map((o) => (
                    <tr key={o.orderId} className="hover:bg-[#FAF9F6]/70">
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#244B3C]">
                        {o.orderId}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-[#252525]">
                          {o.customerName || o.customer?.fullName || 'Customer'}
                        </div>
                        <div className="text-[11px] font-mono text-[#626262]">
                          {o.customerMobile || o.customer?.mobile || 'N/A'}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#626262] whitespace-nowrap">
                        {formatDateTime(o.createdAt)}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[#244B3C]">
                        <span className="inline-flex items-center gap-1">
                          <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                          {formatPrice(o.estimatedTotal)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-[#626262]">
                            {o.paymentMethod}
                          </span>
                          <StatusBadge status={o.paymentStatus} />
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge status={o.orderStatus} />
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          to={`/orders/${encodeURIComponent(o.orderId)}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/70 border border-gray-200 text-xs font-semibold text-[#244B3C]"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </section>
        )}
      </div>
    </AdminLayout>
  );
};
