import React from 'react';
import { ChevronDown } from 'lucide-react';

export default function SelectField({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  selectClassName = '',
  placeholder = 'Select an option',
  ...props
}) {
  const selectId = id || name || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5"
        >
          {label}
          {required && <span className="text-restrainedred-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative rounded-lg shadow-sm">
        <select
          id={selectId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={`block w-full appearance-none rounded-lg text-sm transition-colors duration-150 border pl-3 pr-9 py-2 bg-white text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-ocean-600 focus:border-transparent disabled:bg-warmgrey-100 disabled:cursor-not-allowed ${
            error
              ? 'border-restrainedred-500 focus:ring-restrainedred-500'
              : 'border-warmgrey-300 hover:border-warmgrey-400'
          } ${selectClassName}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt;
            const optLabel = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={optVal} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>

        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted-400">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>

      {error ? (
        <p className="mt-1 text-xs text-restrainedred-600 font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-muted-500">{helperText}</p>
      ) : null}
    </div>
  );
}

