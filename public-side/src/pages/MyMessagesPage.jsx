import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  Calendar,
  MapPin,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Send,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePwa } from '../context/PwaContext';
import { OfflineConnectionCard } from '../components/pwa/OfflineConnectionCard';
import { getCustomerMessages } from '../services/messageService';
import { MessageStatusBadge } from '../components/messages/MessageStatusBadge';

const formatMessageDate = (value) => {
  if (!value) return '—';
  const dateObj =
    typeof value?.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return '—';
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const MyMessagesPage = () => {
  const { currentUser, loading: authLoading } = useAuth();
  const { isOnline } = usePwa();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const initialLoadDoneRef = useRef(false);

  const loadMessages = useCallback(
    async ({ silent = false } = {}) => {
      if (!currentUser?.uid || navigator.onLine === false) {
        setMessages([]);
        setLoading(false);
        return;
      }

      if (!silent || !initialLoadDoneRef.current) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      try {
        const list = await getCustomerMessages(currentUser.uid);
        setMessages(list);
        initialLoadDoneRef.current = true;
      } catch (err) {
        console.error('Error loading customer messages:', err);
        setError(
          err?.message ||
            'Could not load your inquiry history. Please refresh to try again.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentUser]
  );

  useEffect(() => {
    document.title = 'My Messages | AP Furniture';
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (isOnline) {
        loadMessages({ silent: false });
      } else {
        setMessages([]);
        setLoading(false);
      }
    }
  }, [authLoading, isOnline, loadMessages]);

  useEffect(() => {
    if (authLoading || !currentUser?.uid) return undefined;

    const handleRefreshTrigger = () => {
      if (document.visibilityState === 'visible') {
        loadMessages({ silent: true });
      }
    };

    window.addEventListener('focus', handleRefreshTrigger);
    document.addEventListener('visibilitychange', handleRefreshTrigger);

    return () => {
      window.removeEventListener('focus', handleRefreshTrigger);
      document.removeEventListener('visibilitychange', handleRefreshTrigger);
    };
  }, [authLoading, currentUser?.uid, loadMessages]);

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-10 sm:py-14">
      <div className="container-custom max-w-5xl">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-gray-200">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-accent-dark block mb-1">
              Customer Concierge
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary">
              My Messages & Inquiries
            </h1>
            <p className="text-sm text-brandText-muted mt-1.5">
              Track consultation requests and messages sent from your signed-in account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadMessages({ silent: true })}
              disabled={loading || refreshing}
              className="btn-secondary px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <Link
              to="/contact"
              className="btn-primary px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>New Inquiry</span>
            </Link>
          </div>
        </div>

        {/* Offline / Loading State */}
        {!isOnline ? (
          <OfflineConnectionCard
            title="Connect to View My Messages"
            message="Inquiry statuses and concierge updates are synced live from Cloud Firestore and are unavailable while offline."
            onRetry={() => loadMessages({ silent: false })}
          />
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-soft animate-pulse space-y-4"
              >
                <div className="flex justify-between items-center">
                  <div className="h-5 w-44 bg-gray-200 rounded-md" />
                  <div className="h-6 w-24 bg-gray-200 rounded-full" />
                </div>
                <div className="h-4 w-3/4 bg-gray-100 rounded-md" />
                <div className="h-10 w-full bg-gray-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : error ? (
          /* Error State */
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-red-200 shadow-soft text-center max-w-xl mx-auto">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h2 className="font-serif text-xl font-bold text-primary">
              Unable to Load Inquiries
            </h2>
            <p className="text-sm text-brandText-muted mt-1.5 mb-5">{error}</p>
            <button
              type="button"
              onClick={() => loadMessages({ silent: false })}
              className="btn-primary px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : messages.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-3xl p-10 sm:p-14 border border-gray-100 shadow-soft text-center max-w-2xl mx-auto space-y-5">
            <div className="w-16 h-16 rounded-full bg-secondary-light flex items-center justify-center mx-auto text-primary">
              <MessageSquare className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-bold text-primary">
                No Messages Submitted Yet
              </h2>
              <p className="text-sm text-brandText-muted mt-2 max-w-md mx-auto leading-relaxed">
                Questions about custom timber finishes, dimensions, or scheduling an interior studio visit? Send an inquiry while signed in to track its status here.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/contact"
                className="btn-primary px-6 py-3 text-sm font-semibold inline-flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Contact Concierge</span>
              </Link>
              <Link
                to="/my-orders"
                className="btn-secondary px-5 py-3 text-sm font-semibold"
              >
                View My Orders
              </Link>
            </div>
          </div>
        ) : (
          /* Inquiry Cards List */
          <div className="space-y-4">
            {messages.map((msg) => (
              <article
                key={msg.messageId}
                className="bg-white rounded-3xl p-5 sm:p-7 border border-gray-100 shadow-soft hover:shadow-card transition-all duration-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-gray-100">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-brandText-muted">
                      <span className="font-mono font-semibold text-primary bg-secondary-light px-2.5 py-0.5 rounded-full">
                        {msg.messageId}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-accent" />
                        Sent {formatMessageDate(msg.createdAt)}
                      </span>
                    </div>
                    <h2 className="font-serif text-lg sm:text-xl font-bold text-primary break-words pt-1">
                      {msg.subject || 'General Consultation Inquiry'}
                    </h2>
                  </div>

                  <MessageStatusBadge status={msg.status} />
                </div>

                <p className="text-sm text-brandText-muted mt-4 line-clamp-2 leading-relaxed">
                  {msg.message}
                </p>

                <div className="mt-5 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brandText-muted">
                    {msg.studio && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                        <span className="truncate max-w-[260px] sm:max-w-xs">
                          {msg.studio}
                        </span>
                      </span>
                    )}
                    <span>
                      Last updated:{' '}
                      <strong className="text-brandText font-medium">
                        {formatMessageDate(msg.updatedAt || msg.createdAt)}
                      </strong>
                    </span>
                  </div>

                  <Link
                    to={`/my-messages/${encodeURIComponent(msg.messageId)}`}
                    className="btn-outline px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 group self-start sm:self-auto"
                  >
                    <span>View Status & Details</span>
                    <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            ))}

            <div className="pt-2 text-center">
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-accent transition-colors"
              >
                <span>Need help with another room or order? Send a new inquiry</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
