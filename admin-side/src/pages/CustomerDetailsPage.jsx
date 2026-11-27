import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, User, ShoppingBag, ShieldCheck } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { getCustomerWithOrders } from '../services/customerAdminService';
import { formatPrice, formatDateTime } from '../utils/formatters';

export const CustomerDetailsPage = () => {
  const { customerUid } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);

  const loadCustomer = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    try {
      const res = await getCustomerWithOrders(customerUid);
      if (!res) {
        setErrorObj({ status: 'not-found', message: 'Customer profile not found.' });
      } else {
        setData(res);
      }
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, [customerUid]);

  useEffect(() => {
    document.title = 'Customer Details | AP Furniture Admin';
    loadCustomer();
  }, [loadCustomer]);

  return (
    <AdminLayout title="Customer Profile (Read-Only)">
      <div className="space-y-5 max-w-6xl">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244B3C] hover:text-[#B99A62]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Customers</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading customer profile & order history..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load customer"
            message={errorObj.message}
            onRetry={loadCustomer}
          />
        ) : (
          data && (
            <>
              <section className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-soft space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#244B3C]/10 text-[#244B3C] flex items-center justify-center">
                      <User className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#244B3C]">
                        {data.profile.displayName || 'AP Furniture Customer'}
                      </h2>
                      <p className="text-xs text-[#626262]">{data.profile.email}</p>
                      <p className="text-[11px] font-mono text-[#8E8E8E] mt-0.5">
                        UID: {data.profile.uid}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] border border-gray-200 text-[11px] font-semibold text-[#244B3C]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Read-Only Profile</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                    <span className="text-[#626262] block">Registered</span>
                    <strong className="text-[#244B3C] font-semibold mt-0.5 block">
                      {formatDateTime(data.profile.createdAt)}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                    <span className="text-[#626262] block">Total Orders</span>
                    <strong className="font-serif text-xl font-bold text-[#244B3C] block">
                      {data.summary.totalOrders}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                    <span className="text-[#626262] block">Total Placed Value</span>
                    <strong className="font-serif text-xl font-bold text-[#244B3C] block">
                      {formatPrice(data.summary.totalOrderValue)}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-200/70">
                    <span className="text-[#626262] block">Delivered Order Value</span>
                    <strong className="font-serif text-xl font-bold text-emerald-700 block">
                      {formatPrice(data.summary.deliveredOrderValue)}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-soft space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                  <ShoppingBag className="w-5 h-5 text-[#244B3C]" />
                  <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                    Order History ({data.orders.length})
                  </h3>
                </div>

                {data.orders.length === 0 ? (
                  <EmptyState
                    icon={ShoppingBag}
                    title="No Orders Placed Yet"
                    description="This customer has not placed any Cash on Delivery orders yet."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-[#626262]">
                          <th className="py-3 pr-4 font-bold">Order ID</th>
                          <th className="py-3 pr-4 font-bold">Date</th>
                          <th className="py-3 pr-4 font-bold">Items</th>
                          <th className="py-3 pr-4 font-bold">Amount</th>
                          <th className="py-3 pr-4 font-bold">Payment</th>
                          <th className="py-3 font-bold">Order Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {data.orders.map((o) => (
                          <tr key={o.orderId} className="hover:bg-[#FAF9F6]/70">
                            <td className="py-3 pr-4 font-mono text-xs font-semibold">
                              <Link
                                to={`/orders/${encodeURIComponent(o.orderId)}`}
                                className="text-[#244B3C] hover:text-[#B99A62] underline"
                              >
                                {o.orderId}
                              </Link>
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#626262]">
                              {formatDateTime(o.createdAt)}
                            </td>
                            <td className="py-3 pr-4">{o.itemCount}</td>
                            <td className="py-3 pr-4 font-semibold text-[#244B3C]">
                              {formatPrice(o.estimatedTotal)}
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge status={o.paymentStatus} />
                            </td>
                            <td className="py-3">
                              <StatusBadge status={o.orderStatus} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )
        )}
      </div>
    </AdminLayout>
  );
};
