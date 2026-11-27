import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No Records Available',
  description = 'No matching data is currently stored in Firestore.',
  action = null,
}) => {
  return (
    <div className="py-10 px-6 text-center rounded-2xl bg-[#FAF9F6] border border-gray-200/70 space-y-3">
      <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EAE4D8]/60 text-[#244B3C] flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-serif text-lg font-bold text-[#244B3C]">{title}</h3>
      <p className="text-xs sm:text-sm text-[#626262] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
};
