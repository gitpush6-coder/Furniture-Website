import React from 'react';
import {
  Inbox,
  Clock,
  CheckCircle2,
  CheckCheck,
  Check,
  Info,
} from 'lucide-react';

const MESSAGE_STAGES = [
  {
    key: 'new',
    label: 'New',
    description: 'Your inquiry was safely received by AP Furniture.',
    icon: Inbox,
  },
  {
    key: 'in progress',
    label: 'In Progress',
    description: 'Our studio concierge is reviewing your request.',
    icon: Clock,
  },
  {
    key: 'responded',
    label: 'Responded',
    description: 'Marked as responded by our design concierge team.',
    icon: CheckCircle2,
  },
  {
    key: 'closed',
    label: 'Closed',
    description: 'Inquiry completed and archived.',
    icon: CheckCheck,
  },
];

const formatStageTimestamp = (value) => {
  if (!value) return null;
  const dateObj =
    typeof value?.toDate === 'function'
      ? value.toDate()
      : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return null;
  return dateObj.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Customer-facing inquiry progress timeline backed strictly by Firestore status and timestamps.
 */
export const MessageProgressTimeline = ({
  status = 'New',
  createdAt,
  readAt,
  respondedAt,
  closedAt,
  updatedAt,
}) => {
  const normalized = (status || 'New').trim().toLowerCase();
  const stageIndex = MESSAGE_STAGES.findIndex((s) => s.key === normalized);
  const currentIndex = stageIndex >= 0 ? stageIndex : 0;

  const resolveStageTime = (key) => {
    switch (key) {
      case 'new':
        return formatStageTimestamp(createdAt);
      case 'in progress':
        return formatStageTimestamp(
          readAt || (currentIndex === 1 ? updatedAt : null)
        );
      case 'responded':
        return formatStageTimestamp(
          respondedAt || (currentIndex === 2 ? updatedAt : null)
        );
      case 'closed':
        return formatStageTimestamp(
          closedAt || (currentIndex === 3 ? updatedAt : null)
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Desktop horizontal stepper */}
      <div className="hidden sm:block pt-2 pb-1">
        <div className="relative flex items-start justify-between">
          <div
            className="absolute top-5 left-6 right-6 h-0.5 bg-gray-200 z-0"
            aria-hidden="true"
          >
            <div
              className="h-full bg-primary transition-all duration-500 rounded-full"
              style={{
                width: `${(currentIndex / (MESSAGE_STAGES.length - 1)) * 100}%`,
              }}
            />
          </div>

          {MESSAGE_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isDone = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            const timeLabel = resolveStageTime(stage.key);

            return (
              <div
                key={stage.key}
                className="relative z-10 flex flex-col items-center text-center w-1/4 px-2"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 shadow-xs ${
                    isCurrent
                      ? 'bg-primary text-white border-primary ring-4 ring-primary/15 scale-105'
                      : isDone
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-gray-400 border-gray-200'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>

                <p
                  className={`mt-2.5 text-xs font-bold leading-tight ${
                    isCurrent
                      ? 'text-primary'
                      : isDone
                      ? 'text-emerald-700'
                      : 'text-gray-400'
                  }`}
                >
                  {stage.label}
                </p>

                <p className="text-[11px] text-brandText-muted mt-1 leading-snug max-w-[160px]">
                  {stage.description}
                </p>

                {timeLabel && (isDone || isCurrent) && (
                  <p className="text-[10px] font-medium text-accent-dark mt-1.5">
                    {timeLabel}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile vertical timeline */}
      <div className="sm:hidden space-y-4">
        {MESSAGE_STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isLast = idx === MESSAGE_STAGES.length - 1;
          const timeLabel = resolveStageTime(stage.key);

          return (
            <div key={stage.key} className="relative flex gap-3.5">
              {!isLast && (
                <div
                  className={`absolute left-4 top-9 bottom-[-16px] w-0.5 ${
                    isDone ? 'bg-emerald-500' : 'bg-gray-200'
                  }`}
                  aria-hidden="true"
                />
              )}

              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border-2 ${
                  isCurrent
                    ? 'bg-primary text-white border-primary ring-4 ring-primary/15'
                    : isDone
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-gray-400 border-gray-200'
                }`}
              >
                {isDone ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
              </div>

              <div className="pb-2 min-w-0">
                <p
                  className={`text-sm font-bold leading-tight ${
                    isCurrent
                      ? 'text-primary'
                      : isDone
                      ? 'text-emerald-700'
                      : 'text-gray-400'
                  }`}
                >
                  {stage.label}
                </p>
                <p className="text-xs text-brandText-muted mt-0.5 leading-relaxed">
                  {stage.description}
                </p>
                {timeLabel && (isDone || isCurrent) && (
                  <p className="text-[11px] font-medium text-accent-dark mt-1">
                    {timeLabel}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Honest status guidance without making email-delivery claims */}
      {currentIndex >= 2 && (
        <div className="p-3.5 rounded-2xl bg-secondary-light/80 border border-secondary-dark/30 flex items-start gap-2.5 text-xs text-brandText-muted">
          <Info className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Your inquiry status has been updated to{' '}
            <span className="font-semibold text-primary">
              {MESSAGE_STAGES[currentIndex].label}
            </span>{' '}
            by our studio team. Replies from our design concierge are shared directly via your phone number or email address, or by calling the selected studio.
          </p>
        </div>
      )}
    </div>
  );
};
