import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, Search, RefreshCw, ArrowRight, ShieldCheck } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Pagination } from '../components/common/Pagination';
import { useDebounce } from '../hooks/useDebounce';
import { usePagination } from '../hooks/usePagination';
import { listCustomers } from '../services/customerAdminService';
import { formatDate } from '../utils/formatters';

export const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 200);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    try {
      const list = await listCustomers();
      setCustomers(list);
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Customers | AP Furniture Admin';
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        String(c.displayName || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.uid || '').toLowerCase().includes(q)
    );
  }, [customers, debouncedSearch]);

  const { page, setPage, pageSize, totalItems, totalPages, paginatedItems, resetPage } =
    usePagination(filtered, 12);

  useEffect(() => {
    resetPage();
  }, [debouncedSearch]);

  return (
    <AdminLayout title="Customers Directory">
      <div className="space-y-4 sm:space-y-5">
        <div className="bg-white rounded-2xl px-5 py-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B99A62]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#244B3C]" />
              <span>Read-Only Directory</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C]">
              Registered Customers ({customers.length})
            </h2>
            <p className="text-xs text-[#626262]">
              Inspect customer profiles and order history safely without editing credentials or deleting accounts.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-gray-200 text-xs font-semibold text-[#244B3C] inline-flex items-center gap-1.5 self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200/80 shadow-soft">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by customer name, email, or UID..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading customer profiles..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load customers"
            message={errorObj.message}
            onRetry={loadData}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Customers Found"
            description="No customer profiles matched your search criteria."
          />
        ) : (
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-soft space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-[#626262]">
                    <th className="py-3 pr-4 font-bold">Customer Name</th>
                    <th className="py-3 pr-4 font-bold">Email</th>
                    <th className="py-3 pr-4 font-bold">UID</th>
                    <th className="py-3 pr-4 font-bold">Registered Date</th>
                    <th className="py-3 text-right font-bold">Orders &amp; Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedItems.map((c) => (
                    <tr key={c.uid} className="hover:bg-[#FAF9F6]/70">
                      <td className="py-3.5 pr-4 font-semibold text-[#244B3C]">
                        {c.displayName || 'AP Furniture Customer'}
                      </td>
                      <td className="py-3.5 pr-4 text-[#252525]">{c.email || 'N/A'}</td>
                      <td className="py-3.5 pr-4 font-mono text-[11px] text-[#626262]">
                        {c.uid}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#626262]">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          to={`/customers/${encodeURIComponent(c.uid)}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/70 border border-gray-200 text-xs font-semibold text-[#244B3C]"
                        >
                          <span>View Profile</span>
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
