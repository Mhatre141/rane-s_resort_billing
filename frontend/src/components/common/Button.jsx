import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  onClick,
  className = '',
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-colors duration-150 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-1 select-none disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-ocean-600 hover:bg-ocean-700 text-white shadow-sm focus:ring-ocean-500 border border-transparent',
    secondary: 'bg-sand-100 hover:bg-sand-200 text-ocean-900 border border-warmgrey-300 shadow-sm focus:ring-ocean-500',
    outline: 'bg-transparent hover:bg-ocean-50 text-ocean-700 border border-ocean-600/60 focus:ring-ocean-500',
    danger: 'bg-restrainedred-500 hover:bg-restrainedred-600 text-white shadow-sm focus:ring-restrainedred-500 border border-transparent',
    ghost: 'bg-transparent hover:bg-sand-100 text-ocean-800 focus:ring-ocean-500 border border-transparent',
  };

  const sizes = {
    xs: 'text-xs px-2.5 py-1.5 space-x-1.5',
    sm: 'text-xs sm:text-sm px-3 py-1.5 space-x-2',
    md: 'text-sm px-4 py-2 space-x-2',
    lg: 'text-base px-5 py-2.5 space-x-2.5',
  };

  const iconSizes = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className={`${iconSizes[size]} animate-spin`} />
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className={iconSizes[size]} />}
          <span>{children}</span>
          {Icon && iconPosition === 'right' && <Icon className={iconSizes[size]} />}
        </>
      )}
    </button>
  );
}

