import React from 'react';

export default function InputField({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  helperText,
  icon: Icon,
  required = false,
  disabled = false,
  className = '',
  inputClassName = '',
  ...props
}) {
  const inputId = id || name || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5"
        >
          {label}
          {required && <span className="text-restrainedred-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative rounded-lg shadow-sm">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-400">
            <Icon className="h-4 w-4" />
          </div>
        )}

        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          className={`block w-full rounded-lg text-sm transition-colors duration-150 border ${
            Icon ? 'pl-9' : 'pl-3'
          } pr-3 py-2 bg-white text-charcoal-900 placeholder:text-muted-400 focus:outline-none focus:ring-2 focus:ring-ocean-600 focus:border-transparent disabled:bg-warmgrey-100 disabled:cursor-not-allowed ${
            error
              ? 'border-restrainedred-500 focus:ring-restrainedred-500'
              : 'border-warmgrey-300 hover:border-warmgrey-400'
          } ${inputClassName}`}
          {...props}
        />
      </div>

      {error ? (
        <p className="mt-1 text-xs text-restrainedred-600 font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-muted-500">{helperText}</p>
      ) : null}
    </div>
  );
}

