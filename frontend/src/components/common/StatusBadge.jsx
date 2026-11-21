import React from 'react';

export default function StatusBadge({
  status = 'Active',
  variant,
  showDot = true,
  className = '',
}) {
  const normalized = (variant || status || '').toLowerCase();

  let styles = 'bg-sand-100 text-charcoal-700 border-warmgrey-300';
  let dotColor = 'bg-driftwood-400';

  if (['paid', 'active', 'success', 'completed'].includes(normalized)) {
    styles = 'bg-subtlegreen-50 text-subtlegreen-700 border-subtlegreen-100';
    dotColor = 'bg-subtlegreen-500';
  } else if (['partial', 'occupied', 'warning', 'in-progress'].includes(normalized)) {
    styles = 'bg-mutedamber-50 text-mutedamber-700 border-mutedamber-100';
    dotColor = 'bg-mutedamber-500';
  } else if (['pending', 'vacant', 'neutral', 'draft'].includes(normalized)) {
    styles = 'bg-sand-100 text-ocean-800 border-sand-300';
    dotColor = 'bg-seafoam-500';
  } else if (['inactive', 'cancelled', 'danger', 'overdue', 'failed'].includes(normalized)) {
    styles = 'bg-restrainedred-50 text-restrainedred-700 border-restrainedred-100';
    dotColor = 'bg-restrainedred-500';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border select-none ${styles} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColor}`} />}
      <span>{status}</span>
    </span>
  );
}

