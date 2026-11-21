import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No data available',
  description = 'No items found at this time.',
  action,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-8 px-4 ${className}`}>
      <div className="w-12 h-12 rounded-xl bg-sand-100 flex items-center justify-center text-driftwood-500 mb-3 border border-sand-300">
        <Icon className="w-6 h-6" />
      </div>
      <h4 className="text-base font-resort font-bold text-ocean-900 mb-1">
        {title}
      </h4>
      <p className="text-xs text-muted-500 max-w-sm mb-4 leading-relaxed">
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}

