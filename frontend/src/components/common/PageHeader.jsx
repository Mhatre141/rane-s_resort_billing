import React from 'react';

export default function PageHeader({
  title,
  subtitle,
  breadcrumb = [],
  action,
  className = '',
}) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-warmgrey-200 mb-6 ${className}`}>
      <div>
        {breadcrumb.length > 0 && (
          <nav className="flex items-center space-x-1.5 text-xs text-muted-400 mb-1">
            {breadcrumb.map((item, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span className="text-warmgrey-400">/</span>}
                <span className={idx === breadcrumb.length - 1 ? 'text-ocean-800 font-medium' : 'text-muted-500'}>
                  {item}
                </span>
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-2xl sm:text-3xl font-resort font-bold text-ocean-900 tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted-500 mt-1">
            {subtitle}
          </p>
        )}
      </div>

      {action && (
        <div className="flex-shrink-0 flex items-center space-x-2">
          {action}
        </div>
      )}
    </div>
  );
}

