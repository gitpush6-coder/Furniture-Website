import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Mail,
  Phone,
  User,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePwa } from '../context/PwaContext';
import { OfflineConnectionCard } from '../components/pwa/OfflineConnectionCard';
import { getCustomerMessageById } from '../services/messageService';
import { MessageStatusBadge } from '../components/messages/MessageStatusBadge';
import { MessageProgressTimeline } from '../components/messages/MessageProgressTimeline';

const formatFullDateTime = (value) => {
  if (!value) return '—';
  const dateObj =
    typeof value?.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return '—';
  return dateObj.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const MessageDetailsPage = () => {
  const { messageId } = useParams();
  const { currentUser, loading: authLoading } = useAuth();
  const { isOnline } = usePwa();
  const [inquiry, setInquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const initialLoadDoneRef = useRef(false);

  const loadInquiry = useCallback(
    async ({ silent = false } = {}) => {
      if (!currentUser?.uid || !messageId || navigator.onLine === false) {
        setInquiry(null);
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
        const found = await getCustomerMessageById(currentUser.uid, messageId);
        if (!found) {
          setInquiry(null);
          setError(
            'This inquiry could not be found or is not linked to your signed-in account.'
          );
        } else {
          setInquiry(found);
          initialLoadDoneRef.current = true;
        }
      } catch (err) {
        console.error('Error loading customer inquiry details:', err);
        setInquiry(null);
        setError(
          err?.message ||
            'Unable to retrieve inquiry details right now. Please try again.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentUser?.uid, messageId]
  );

  useEffect(() => {
    document.title = messageId
      ? `Inquiry ${messageId} | AP Furniture`
      : 'Inquiry Details | AP Furniture';
  }, [messageId]);

  useEffect(() => {
    if (!authLoading) {
      if (isOnline) {
        loadInquiry({ silent: false });
      } else {
        setInquiry(null);
        setLoading(false);
      }
    }
  }, [authLoading, isOnline, loadInquiry]);

  useEffect(() => {
    if (authLoading || !currentUser?.uid || !messageId) return undefined;

    const handleRefreshTrigger = () => {
      if (document.visibilityState === 'visible') {
        loadInquiry({ silent: true });
      }
    };

    window.addEventListener('focus', handleRefreshTrigger);
    document.addEventListener('visibilitychange', handleRefreshTrigger);

    return () => {
      window.removeEventListener('focus', handleRefreshTrigger);
      document.removeEventListener('visibilitychange', handleRefreshTrigger);
    };
  }, [authLoading, currentUser?.uid, messageId, loadInquiry]);

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-10 sm:py-14">
      <div className="container-custom max-w-4xl space-y-6">
        {/* Back Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/my-messages"
            className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Messages</span>
          </Link>

          {inquiry && (
            <button
              type="button"
              onClick={() => loadInquiry({ silent: true })}
              disabled={loading || refreshing}
              className="btn-secondary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Status'}</span>
            </button>
          )}
        </div>

        {/* Offline / Loading State */}
        {!isOnline ? (
          <OfflineConnectionCard
            title="Connect to View Inquiry Details"
            message="Live message status progression and concierge timestamps require an internet connection."
            onRetry={() => loadInquiry({ silent: false })}
            backTo="/my-messages"
            backLabel="Back to My Messages"
          />
        ) : loading ? (
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-soft animate-pulse space-y-6">
            <div className="flex justify-between items-center">
              <div className="h-7 w-56 bg-gray-200 rounded-md" />
              <div className="h-7 w-28 bg-gray-200 rounded-full" />
            </div>
            <div className="h-24 w-full bg-gray-100 rounded-2xl" />
            <div className="h-40 w-full bg-gray-100 rounded-2xl" />
          </div>
        ) : error || !inquiry ? (
          /* Error / Not Found / Access Denied State */
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-gray-200 shadow-soft text-center max-w-xl mx-auto space-y-4">
            <AlertCircle className="w-11 h-11 text-amber-600 mx-auto" />
            <h1 className="font-serif text-2xl font-bold text-primary">
              Inquiry Unavailable
            </h1>
            <p className="text-sm text-brandText-muted leading-relaxed">
              {error || 'We could not display this inquiry.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/my-messages"
                className="btn-primary px-5 py-2.5 text-sm font-semibold"
              >
                Return to My Messages
              </Link>
              <button
                type="button"
                onClick={() => loadInquiry({ silent: false })}
                className="btn-secondary px-5 py-2.5 text-sm font-semibold"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Inquiry Overview & Timeline */}
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-soft space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-gray-100">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-brandText-muted">
                    <span className="font-mono font-semibold text-primary bg-secondary-light px-2.5 py-0.5 rounded-full">
                      {inquiry.messageId}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-accent" />
                      Submitted {formatFullDateTime(inquiry.createdAt)}
                    </span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-primary break-words pt-1">
                    {inquiry.subject || 'Consultation Inquiry'}
                  </h1>
                </div>

                <div className="flex-shrink-0">
                  <MessageStatusBadge status={inquiry.status} />
                </div>
              </div>

              <MessageProgressTimeline
                status={inquiry.status}
                createdAt={inquiry.createdAt}
                readAt={inquiry.readAt}
                respondedAt={inquiry.respondedAt}
                closedAt={inquiry.closedAt}
                updatedAt={inquiry.updatedAt}
              />

              {/* Key Timestamps Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brandText-muted flex items-center gap-1">
                    <Clock className="w-3 h-3 text-accent" />
                    Submitted
                  </p>
                  <p className="text-xs font-semibold text-primary mt-1">
                    {formatFullDateTime(inquiry.createdAt)}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brandText-muted">
                    Last Updated
                  </p>
                  <p className="text-xs font-semibold text-primary mt-1">
                    {formatFullDateTime(inquiry.updatedAt || inquiry.createdAt)}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brandText-muted">
                    Responded
                  </p>
                  <p className="text-xs font-semibold text-primary mt-1">
                    {formatFullDateTime(inquiry.respondedAt)}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-gray-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brandText-muted">
                    Closed
                  </p>
                  <p className="text-xs font-semibold text-primary mt-1">
                    {formatFullDateTime(inquiry.closedAt)}
                  </p>
                </div>
              </div>
            </section>

            {/* Submitted Message & Contact Details */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-soft space-y-4">
                <div className="flex items-center gap-2 text-primary">
                  <MessageSquare className="w-4 h-4 text-accent" />
                  <h2 className="font-serif text-lg font-bold">Your Message</h2>
                </div>
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F6] border border-gray-100 text-sm text-brandText leading-relaxed whitespace-pre-line break-words">
                  {inquiry.message}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-soft space-y-4 h-fit">
                <h2 className="font-serif text-lg font-bold text-primary">
                  Submission Details
                </h2>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <User className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <dt className="text-brandText-muted">Submitted Name</dt>
                      <dd className="font-semibold text-brandText break-words">
                        {inquiry.name || '—'}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <dt className="text-brandText-muted">Email</dt>
                      <dd className="font-semibold text-brandText break-all">
                        {inquiry.email || '—'}
                      </dd>
                    </div>
                  </div>

                  {inquiry.phone && (
                    <div className="flex items-start gap-2.5">
                      <Phone className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <dt className="text-brandText-muted">Phone</dt>
                        <dd className="font-semibold text-brandText">
                          {inquiry.phone}
                        </dd>
                      </div>
                    </div>
                  )}

                  {inquiry.studio && (
                    <div className="flex items-start gap-2.5 pt-2 border-t border-gray-100">
                      <MapPin className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <dt className="text-brandText-muted">Preferred Studio</dt>
                        <dd className="font-semibold text-brandText leading-relaxed">
                          {inquiry.studio}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
};
