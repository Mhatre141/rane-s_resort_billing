import React from 'react';

export default function Card({
  children,
  className = '',
  hoverEffect = false,
  padding = 'default',
  ...props
}) {
  const paddings = {
    none: 'p-0',
    sm: 'p-4',
    default: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={`bg-white rounded-xl border border-warmgrey-200 shadow-sm ${
        hoverEffect ? 'hover:shadow-md transition-shadow duration-150' : ''
      } ${paddings[padding] || paddings.default} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon: Icon,
  className = '',
}) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 mb-4 border-b border-warmgrey-200 gap-2 ${className}`}>
      <div className="flex items-center space-x-3">
        {Icon && (
          <div className="p-2 bg-sand-100 text-ocean-700 rounded-lg">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div>
          {title && <h3 className="font-resort font-bold text-lg text-ocean-900 leading-snug">{title}</h3>}
          {subtitle && <p className="text-xs text-muted-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

