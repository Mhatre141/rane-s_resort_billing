import React from 'react';

export default function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'ocean',
  className = '',
}) {
  const iconVariants = {
    ocean: 'bg-ocean-50 text-ocean-700 border-ocean-100',
    seafoam: 'bg-seafoam-50 text-ocean-800 border-seafoam-200',
    sand: 'bg-sand-100 text-driftwood-600 border-sand-300',
    amber: 'bg-mutedamber-50 text-mutedamber-600 border-mutedamber-100',
  };

  return (
    <div
      className={`bg-white rounded-xl p-5 border border-warmgrey-200 shadow-sm hover:shadow transition-shadow duration-150 ${className}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs uppercase font-semibold tracking-wider text-muted-500">
          {title}
        </span>
        {Icon && (
          <div className={`p-2.5 rounded-lg border ${iconVariants[variant] || iconVariants.ocean}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="text-2xl sm:text-3xl font-bold text-ocean-900 tracking-tight">
        {value}
      </div>

      {subtitle && (
        <p className="text-xs text-muted-400 mt-1.5 flex items-center">
          {subtitle}
        </p>
      )}
    </div>
  );
}

