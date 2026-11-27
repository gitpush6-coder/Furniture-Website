import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  Copy,
  CheckCircle2,
  Clock,
  MessageSquare,
  RotateCcw,
  Lock,
  PlayCircle,
  StickyNote,
  Send,
  MapPin,
} from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoadingState } from '../components/common/LoadingState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useToast } from '../context/ToastContext';
import {
  addMessageNote,
  getMessageById,
  listMessageNotes,
  markMessageAsRead,
  updateMessageStatus,
} from '../services/messageAdminService';
import { formatDateTime } from '../utils/formatters';
import { MESSAGE_STATUS_TRANSITIONS } from '../utils/validators';

export const MessageDetailsPage = () => {
  const { messageId } = useParams();
  const { adminUser, adminProfile } = useAdminAuth();
  const { addToast } = useToast();

  const [msg, setMsg] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [confirmAction, setConfirmAction] = useState(null);
  const [updating, setUpdating] = useState(false);

  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorObj(null);
    setActionError(null);
    try {
      const [msgData, notesData] = await Promise.all([
        getMessageById(messageId),
        listMessageNotes(messageId).catch(() => []),
      ]);
      if (!msgData) {
        setErrorObj({ status: 'not-found', message: `Message "${messageId}" was not found.` });
        setMsg(null);
      } else {
        setMsg(msgData);
        setNotes(notesData);
      }
    } catch (err) {
      setErrorObj(err);
    } finally {
      setLoading(false);
    }
  }, [messageId]);

  useEffect(() => {
    document.title = `Message ${messageId} | AP Furniture Admin`;
    loadData();
  }, [loadData, messageId]);

  const handleMarkAsRead = async () => {
    if (!msg || msg.readAt) return;
    setUpdating(true);
    setActionError(null);
    try {
      const updated = await markMessageAsRead(messageId);
      setMsg(updated);
      addToast({
        title: 'Marked as Read',
        message: 'Read receipt recorded without modifying inquiry status.',
        type: 'success',
      });
    } catch (err) {
      const errorMsg = err?.message || 'Unable to mark message as read.';
      setActionError({
        status: err?.status || 'error',
        message: errorMsg,
      });
      addToast({ title: 'Action Failed', message: errorMsg, type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmTransition = async () => {
    if (!confirmAction?.targetStatus) return;
    setUpdating(true);
    setActionError(null);
    try {
      const updated = await updateMessageStatus(messageId, confirmAction.targetStatus);
      setMsg(updated);
      setConfirmAction(null);
      addToast({
        title: 'Message Status Updated',
        message: `Inquiry status updated to "${updated.status}".`,
        type: 'success',
      });
    } catch (err) {
      const errorMsg = err?.message || 'Unable to update message status.';
      setConfirmAction(null);
      setActionError({
        status: err?.status || (err?.code === 'permission-denied' ? 'permission-denied' : 'error'),
        message: errorMsg,
      });
      addToast({ title: 'Update Blocked', message: errorMsg, type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim() || savingNote) return;
    setSavingNote(true);
    try {
      await addMessageNote(messageId, {
        noteText: noteInput,
        authorUid: adminUser?.uid,
        authorName: adminProfile?.displayName || adminUser?.displayName || 'Administrator',
        authorEmail: adminProfile?.email || adminUser?.email || '',
      });
      setNoteInput('');
      const refreshedNotes = await listMessageNotes(messageId);
      setNotes(refreshedNotes);
      addToast({
        title: 'Internal Note Added',
        message: 'Private admin note saved to Firestore.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Failed to Save Note',
        message: err?.message || 'Unable to save internal note.',
        type: 'error',
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handleCopy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast({
        title: 'Copied',
        message: `${label} copied to clipboard.`,
        type: 'info',
      });
    } catch {
      addToast({
        title: 'Copy Unavailable',
        message: 'Clipboard access was denied by browser.',
        type: 'error',
      });
    }
  };

  const allowedTransitions = msg ? MESSAGE_STATUS_TRANSITIONS[msg.status] || [] : [];

  const transitionConfigs = {
    'In Progress': {
      label: msg?.status === 'Closed' ? 'Reopen Message' : 'Start Processing',
      icon: msg?.status === 'Closed' ? RotateCcw : PlayCircle,
      style:
        msg?.status === 'Closed'
          ? 'bg-amber-700 hover:bg-amber-800 text-white'
          : 'bg-[#244B3C] hover:bg-[#19352A] text-white',
      title: msg?.status === 'Closed' ? 'Reopen Closed Inquiry?' : 'Start Processing Inquiry?',
      prompt:
        msg?.status === 'Closed'
          ? `Reopen message "${msg?.subject}" back to "In Progress"?`
          : `Move inquiry from ${msg?.name} to "In Progress"?`,
      confirmLabel: msg?.status === 'Closed' ? 'Reopen Inquiry' : 'Start Processing',
    },
    Responded: {
      label: 'Mark as Responded',
      icon: CheckCircle2,
      style: 'bg-emerald-700 hover:bg-emerald-800 text-white',
      title: 'Confirm Customer Reply Sent?',
      prompt:
        'Confirm that you have replied directly to this customer (via email or phone). This updates status to "Responded" without sending automatic email.',
      confirmLabel: 'Confirm Responded',
    },
    Closed: {
      label: 'Close Message',
      icon: Lock,
      style: 'bg-[#FAF9F6] hover:bg-[#EAE4D8]/80 border border-gray-200 text-[#252525]',
      title: 'Close Inquiry?',
      prompt: `Mark inquiry "${msg?.subject}" as "Closed"? You can reopen it later if follow-up is needed.`,
      confirmLabel: 'Close Message',
    },
  };

  return (
    <AdminLayout title={`Message ${messageId}`}>
      <div className="space-y-4 sm:space-y-5 max-w-6xl">
        <Link
          to="/messages"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244B3C] hover:text-[#B99A62]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Messages Inbox</span>
        </Link>

        {loading ? (
          <LoadingState message="Loading customer message details..." />
        ) : errorObj ? (
          <ErrorBanner
            status={errorObj.status}
            title="Unable to load message"
            message={errorObj.message}
            onRetry={loadData}
          />
        ) : (
          msg && (
            <>
              {/* Header Card */}
              <section className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#B99A62]">
                      {msg.messageId}
                    </span>
                    <StatusBadge status={msg.status} />
                    {!msg.readAt && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Unread
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#244B3C] break-words">
                    {msg.subject}
                  </h2>
                  <p className="text-xs text-[#626262]">
                    From <strong className="text-[#252525]">{msg.name}</strong> · Submitted{' '}
                    {formatDateTime(msg.createdAt)}
                  </p>
                </div>

                {!msg.readAt && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={handleMarkAsRead}
                    className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center flex-shrink-0 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark as Read</span>
                  </button>
                )}
              </section>

              {actionError && (
                <ErrorBanner
                  status={actionError.status}
                  title="Message Update Blocked"
                  message={actionError.message}
                />
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Customer Message & Internal Admin Notes */}
                <div className="lg:col-span-8 space-y-5">
                  <section className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-soft space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-[#244B3C]" />
                        <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                          Customer Inquiry Content
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.message, 'Message text')}
                        className="px-2.5 py-1 rounded-lg border border-gray-200 bg-[#FAF9F6] hover:bg-[#EAE4D8]/60 text-[11px] font-semibold text-[#244B3C] inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Message</span>
                      </button>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FAF9F6] border border-gray-200/70 text-xs sm:text-sm text-[#252525] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.message}
                    </div>

                    {msg.studio && (
                      <div className="flex items-center gap-2 text-xs text-[#626262]">
                        <MapPin className="w-3.5 h-3.5 text-[#B99A62]" />
                        <span>
                          Preferred Studio: <strong className="text-[#244B3C]">{msg.studio}</strong>
                        </span>
                      </div>
                    )}
                  </section>

                  {/* Private Admin Notes Subcollection */}
                  <section className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-soft space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <StickyNote className="w-4 h-4 text-[#B99A62]" />
                        <h3 className="font-serif text-lg font-bold text-[#244B3C]">
                          Private Admin Notes ({notes.length})
                        </h3>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FAF9F6] border border-gray-200 text-[#626262]">
                        Admin-Only
                      </span>
                    </div>

                    <form onSubmit={handleAddNote} className="space-y-2.5">
                      <textarea
                        rows={2}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        maxLength={2000}
                        placeholder="Add a private internal note (call summary, follow-up reminder, timber sample request)..."
                        className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#244B3C]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={!noteInput.trim() || savingNote}
                          className="px-4 py-2 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{savingNote ? 'Saving Note...' : 'Add Internal Note'}</span>
                        </button>
                      </div>
                    </form>

                    {notes.length > 0 && (
                      <div className="space-y-2.5 pt-2 border-t border-gray-100">
                        {notes.map((n) => (
                          <div
                            key={n.id}
                            className="p-3.5 rounded-xl bg-[#FAF9F6] border border-gray-200/70 space-y-1"
                          >
                            <p className="text-xs sm:text-sm text-[#252525] whitespace-pre-wrap break-words">
                              {n.note}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#626262]">
                              <span>
                                By <strong className="text-[#244B3C]">{n.authorName}</strong>
                                {n.authorEmail ? ` (${n.authorEmail})` : ''}
                              </span>
                              <span>{formatDateTime(n.createdAt)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Right Column: Reply Actions + Workflow Transitions + History */}
                <div className="lg:col-span-4 space-y-5">
                  <section className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-3.5">
                    <h3 className="font-serif text-base font-bold text-[#244B3C] pb-2.5 border-b border-gray-100">
                      Contact Customer
                    </h3>

                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-[#626262] block">Email</span>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <strong className="text-[#244B3C] truncate">{msg.email}</strong>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.email, 'Email address')}
                            className="p-1.5 rounded-lg border border-gray-200 text-[#626262] hover:text-[#244B3C]"
                            aria-label="Copy customer email"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {msg.phone && (
                        <div>
                          <span className="text-[#626262] block">Phone</span>
                          <strong className="font-mono text-[#244B3C] block mt-0.5">
                            {msg.phone}
                          </strong>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <a
                        href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(
                          `Re: ${msg.subject}`
                        )}`}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email Customer</span>
                      </a>

                      {msg.phone && (
                        <a
                          href={`tel:${msg.phone.replace(/\s+/g, '')}`}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#FAF9F6] hover:bg-[#EAE4D8]/80 border border-gray-200 text-[#244B3C] text-xs font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Customer</span>
                        </a>
                      )}
                    </div>

                    <p className="text-[11px] text-[#626262] leading-relaxed">
                      Clicking Email Customer opens your default mail client. Mark the message Responded only after you send your reply.
                    </p>
                  </section>

                  <section className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-soft space-y-3.5">
                    <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                      <h3 className="font-serif text-base font-bold text-[#244B3C]">
                        Status Workflow
                      </h3>
                      <StatusBadge status={msg.status} />
                    </div>

                    <div className="space-y-2">
                      {allowedTransitions.map((targetStatus) => {
                        const cfg = transitionConfigs[targetStatus];
                        if (!cfg) return null;
                        const Icon = cfg.icon;
                        return (
                          <button
                            key={targetStatus}
                            type="button"
                            disabled={updating}
                            onClick={() => {
                              setActionError(null);
                              setConfirmAction({
                                targetStatus,
                                title: cfg.title,
                                message: cfg.prompt,
                                confirmLabel: cfg.confirmLabel,
                              });
                            }}
                            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 ${cfg.style}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{cfg.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t border-gray-100 space-y-1.5 text-[11px] text-[#626262]">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Created
                        </span>
                        <span className="font-mono">{formatDateTime(msg.createdAt)}</span>
                      </div>
                      {msg.readAt && (
                        <div className="flex items-center justify-between">
                          <span>Read At</span>
                          <span className="font-mono text-[#244B3C]">
                            {formatDateTime(msg.readAt)}
                          </span>
                        </div>
                      )}
                      {msg.respondedAt && (
                        <div className="flex items-center justify-between">
                          <span>Responded At</span>
                          <span className="font-mono text-emerald-700 font-medium">
                            {formatDateTime(msg.respondedAt)}
                          </span>
                        </div>
                      )}
                      {msg.closedAt && (
                        <div className="flex items-center justify-between">
                          <span>Closed At</span>
                          <span className="font-mono">{formatDateTime(msg.closedAt)}</span>
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </>
          )
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmLabel={confirmAction?.confirmLabel}
        busy={updating}
        onConfirm={handleConfirmTransition}
        onCancel={() => setConfirmAction(null)}
      />
    </AdminLayout>
  );
};
