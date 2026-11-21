import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  className = '',
  size = 'md',
  disabled = false,
  ...props
}) {
  const sizes = {
    sm: 'py-1.5 pl-8 pr-7 text-xs',
    md: 'py-2 pl-9 pr-8 text-sm',
    lg: 'py-2.5 pl-10 pr-9 text-base',
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5 left-2.5',
    md: 'w-4 h-4 left-3',
    lg: 'w-4 h-4 left-3.5',
  };

  return (
    <div className={`relative rounded-lg shadow-sm ${className}`}>
      <div className={`absolute inset-y-0 flex items-center pointer-events-none text-muted-400 ${iconSizes[size]}`}>
        <Search className="w-4 h-4" />
      </div>

      <input
        type="text"
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        className={`block w-full rounded-lg border border-warmgrey-300 bg-white text-charcoal-900 placeholder:text-muted-400 focus:outline-none focus:ring-2 focus:ring-ocean-600 focus:border-transparent transition-colors ${sizes[size]}`}
        {...props}
      />

      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-muted-400 hover:text-charcoal-700 focus:outline-none"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

