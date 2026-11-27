import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquare, Search, RefreshCw, ArrowRight, Mail, Phone } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { useDebounce } from '../hooks/useDebounce';
import { usePagination } from '../hooks/usePagination';
import { listMessages } from '../services/messageAdminService';
import { formatDateTime, toTimestampMs } from '../utils/formatters';
import { VALID_MESSAGE_STATUSES } from '../utils/validators';

export const MessagesPage = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 200);
  const [statusFilter, setStatusFilter] = useState(
    initialStatus && VALID_MESSAGE_STATUSES.includes(initialStatus) ? initialStatus : 'all'
  );
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => {
    if (initialStatus && VALID_MESSAGE_STATUSES.includes(initialStatus)) {
      setStatusFilter(initialStatus);
    }
  }, [initialStatus]);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    try {
      const data = await listMessages();
      setMessages(data);
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Messages | AP Furniture Admin';
    loadMessages();
  }, [loadMessages]);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.status === 'New' || !m.readAt).length,
    [messages]
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return messages
      .filter((m) => {
        const matchesSearch =
          !q ||
          String(m.name || '').toLowerCase().includes(q) ||
          String(m.email || '').toLowerCase().includes(q) ||
          String(m.phone || '').toLowerCase().includes(q) ||
          String(m.subject || '').toLowerCase().includes(q) ||
          String(m.message || '').toLowerCase().includes(q) ||
          String(m.messageId || '').toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const diff = toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt);
        return sortOrder === 'oldest' ? -diff : diff;
      });
  }, [messages, debouncedSearch, statusFilter, sortOrder]);

  const { page, setPage, pageSize, totalItems, totalPages, paginatedItems, resetPage } =
    usePagination(filtered, 10);

  useEffect(() => {
    resetPage();
  }, [debouncedSearch, statusFilter, sortOrder]);

  const resetFilters = () => {
    setSearchInput('');
    setStatusFilter('all');
    setSortOrder('newest');
  };

  return (
    <AdminLayout title="Customer Messages">
      <div className="space-y-4 sm:space-y-5">
        <div className="bg-white rounded-2xl px-5 py-4 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C]">
                Messages Inbox ({messages.length})
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {unreadCount} New / Unread
                </span>
              )}
            </div>
            <p className="text-xs text-[#626262] mt-0.5">
              Review customer inquiries from the public contact form and track responses.
            </p>
          </div>
          <button
            type="button"
            onClick={loadMessages}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/70 border border-gray-200 text-xs font-semibold text-[#244B3C] inline-flex items-center gap-1.5 self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Search, Filter & Sort */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200/80 shadow-soft grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-6">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, subject, or message..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by message status"
            className="md:col-span-3 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
          >
            <option value="all">All Statuses</option>
            {VALID_MESSAGE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort messages"
            className="md:col-span-3 px-3 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading customer messages..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load messages"
            message={errorObj.message}
            onRetry={loadMessages}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No Messages Found"
            description="No customer messages matched your current search or status filter."
            action={
              messages.length > 0 ? (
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
          <section className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#626262] pb-2 border-b border-gray-100">
              <span>
                Showing <strong className="text-[#244B3C]">{filtered.length}</strong> of{' '}
                {messages.length} message(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wider text-[#626262]">
                    <th className="py-2.5 pr-3 font-bold">Customer Name</th>
                    <th className="py-2.5 pr-3 font-bold">Subject</th>
                    <th className="py-2.5 pr-3 font-bold">Email</th>
                    <th className="py-2.5 pr-3 font-bold">Phone</th>
                    <th className="py-2.5 pr-3 font-bold">Received Date</th>
                    <th className="py-2.5 pr-3 font-bold">Status</th>
                    <th className="py-2.5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedItems.map((m) => {
                    const isUnread = !m.readAt || m.status === 'New';
                    return (
                      <tr
                        key={m.messageId}
                        className={`hover:bg-[#FAF9F6]/80 ${isUnread ? 'bg-emerald-50/25' : ''}`}
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2 min-w-[140px]">
                            {isUnread && (
                              <span
                                className="w-2 h-2 rounded-full bg-emerald-600 flex-shrink-0"
                                title="Unread / New inquiry"
                                aria-label="Unread message"
                              />
                            )}
                            <span
                              className={`text-[#244B3C] truncate max-w-[180px] ${
                                isUnread ? 'font-bold' : 'font-medium'
                              }`}
                            >
                              {m.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-3 max-w-[240px]">
                          <Link
                            to={`/messages/${encodeURIComponent(m.messageId)}`}
                            className={`text-[#252525] hover:text-[#244B3C] block truncate ${
                              isUnread ? 'font-semibold' : ''
                            }`}
                          >
                            {m.subject}
                          </Link>
                        </td>
                        <td className="py-3 pr-3 text-xs text-[#626262]">
                          <span className="inline-flex items-center gap-1 max-w-[190px] truncate">
                            <Mail className="w-3 h-3 text-[#B99A62] flex-shrink-0" />
                            <span className="truncate">{m.email}</span>
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-xs font-mono text-[#626262] whitespace-nowrap">
                          {m.phone ? (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-[#B99A62]" />
                              {m.phone}
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-xs text-[#626262] whitespace-nowrap">
                          {formatDateTime(m.createdAt)}
                        </td>
                        <td className="py-3 pr-3">
                          <StatusBadge status={m.status} />
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/messages/${encodeURIComponent(m.messageId)}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/70 border border-gray-200 text-xs font-semibold text-[#244B3C]"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
