import React from 'react';
import {
  PackageCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Truck,
  Home,
  XCircle,
  AlertCircle,
} from 'lucide-react';

/**
 * Standard progression stages for AP Furniture orders
 */
const TRACKING_STAGES = [
  {
    key: 'placed',
    title: 'Order Placed',
    description: 'Received via Cash on Delivery',
    icon: PackageCheck,
  },
  {
    key: 'confirmed',
    title: 'Confirmed',
    description: 'Verified with craftsman team',
    icon: CheckCircle2,
  },
  {
    key: 'processing',
    title: 'Processing',
    description: 'Handcrafted inspection & packaging',
    icon: Sparkles,
  },
  {
    key: 'shipped',
    title: 'Shipped',
    description: 'En route with White Glove logistics',
    icon: Truck,
  },
  {
    key: 'delivered',
    title: 'Delivered',
    description: 'Room-of-choice placement complete',
    icon: Home,
  },
];

/**
 * Maps the stored orderStatus to the index of completed stages (0 to 5)
 */
const getCompletedStageCount = (status) => {
  const normalized = (status || '').trim().toLowerCase();
  switch (normalized) {
    case 'pending':
      return 1; // Stage 0 (Order Placed) is complete
    case 'confirmed':
      return 2; // Stages 0, 1 complete
    case 'processing':
      return 3; // Stages 0, 1, 2 complete
    case 'shipped':
      return 4; // Stages 0, 1, 2, 3 complete
    case 'delivered':
      return 5; // All 5 stages complete
    default:
      // Unknown status: treat gracefully as Stage 0 complete
      return 1;
  }
};

const formatTimelineDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const OrderTrackingTimeline = ({
  orderStatus = 'Pending',
  createdAt,
  updatedAt,
  shippedAt,
  deliveredAt,
}) => {
  const normalizedStatus = (orderStatus || '').trim().toLowerCase();
  const isCancelled = normalizedStatus === 'cancelled';
  const completedCount = isCancelled ? 1 : getCompletedStageCount(orderStatus);

  const formattedPlacedDate = formatTimelineDate(createdAt);
  const stageTimestamps = {
    0: formattedPlacedDate,
    1: normalizedStatus === 'confirmed' ? formatTimelineDate(updatedAt) : null,
    2: normalizedStatus === 'processing' ? formatTimelineDate(updatedAt) : null,
    3: formatTimelineDate(shippedAt),
    4: formatTimelineDate(deliveredAt),
  };

  // Handle Cancelled State
  if (isCancelled) {
    return (
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-red-200 shadow-soft">
        <div className="flex items-center gap-3 pb-4 border-b border-red-100">
          <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-bold text-red-900">
              Order Cancelled
            </h3>
            <p className="text-xs text-red-700">
              This order has been cancelled and is no longer being processed.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-red-50/60 border border-red-100 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>Fulfillment stopped. No payment will be collected on delivery.</span>
          </div>
          {formattedPlacedDate && (
            <span className="text-red-700/80 font-medium">
              Originally placed: {formattedPlacedDate}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/70 shadow-soft space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
            Live Order Status
          </span>
          <h3 className="font-serif text-lg sm:text-xl font-bold text-primary mt-0.5">
            Fulfillment Journey
          </h3>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-light text-primary text-xs font-semibold self-start sm:self-auto border border-secondary-dark/30">
          <Clock className="w-3.5 h-3.5 text-accent" />
          <span>Current: {orderStatus}</span>
        </div>
      </div>

      {/* Progress Track (Horizontal on Tablet/Desktop, Responsive on Mobile) */}
      <div className="relative pt-2 pb-2">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-2 relative">
          {TRACKING_STAGES.map((stage, idx) => {
            const isCompleted = idx < completedCount;
            const isCurrent = idx === completedCount - 1;
            const isUpcoming = idx >= completedCount;
            const Icon = stage.icon;

            return (
              <div
                key={stage.key}
                className="flex md:flex-col items-center md:items-center text-left md:text-center gap-4 md:gap-3 relative group"
              >
                {/* Connecting Line between steps on desktop */}
                {idx < TRACKING_STAGES.length - 1 && (
                  <div
                    className={`hidden md:block absolute top-5 left-1/2 w-full h-0.5 -z-0 transition-colors duration-300 ${
                      idx < completedCount - 1 ? 'bg-primary' : 'bg-gray-200'
                    }`}
                  />
                )}

                {/* Step Node Icon */}
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 relative z-10 transition-all duration-300 ${
                    isCompleted
                      ? 'bg-primary text-secondary-light shadow-soft'
                      : isCurrent
                      ? 'bg-primary/90 text-white ring-4 ring-primary/20'
                      : 'bg-gray-100 text-gray-400 border border-gray-200'
                  }`}
                  aria-label={`${stage.title} - ${isCompleted ? 'Completed' : 'Upcoming'}`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                {/* Step Label & Metadata */}
                <div className="min-w-0 flex-1 md:flex-initial">
                  <h4
                    className={`text-xs sm:text-sm font-bold ${
                      isCompleted ? 'text-primary' : 'text-gray-400'
                    }`}
                  >
                    {stage.title}
                  </h4>
                  <p className="text-[11px] text-brandText-muted mt-0.5 leading-tight">
                    {stage.description}
                  </p>

                  {/* Real Stage Timestamp when recorded */}
                  {stageTimestamps[idx] && (
                    <span className="block font-mono text-[10px] text-primary/80 mt-1 font-semibold">
                      {stageTimestamps[idx]}
                    </span>
                  )}

                  {/* Status Indicator */}
                  {isCompleted && idx > 0 && (
                    <span className="inline-block text-[10px] text-emerald-700 font-semibold mt-1">
                      Completed
                    </span>
                  )}
                  {isUpcoming && (
                    <span className="inline-block text-[10px] text-gray-400 font-medium mt-1">
                      Upcoming
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Logistics Note */}
      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-gray-100 flex items-start gap-3 text-xs text-brandText-muted">
        <Truck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Our White Glove concierge team contacts customers 24 hours prior to dispatch to coordinate scheduled room-of-choice placement and packaging removal.
        </p>
      </div>
    </div>
  );
};
