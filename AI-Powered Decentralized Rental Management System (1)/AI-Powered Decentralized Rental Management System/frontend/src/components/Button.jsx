import React from 'react';

export default function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const baseClasses = "relative overflow-hidden font-semibold rounded-xl flex items-center justify-center gap-2 transition-all duration-200";
  
  const variants = {
    primary: "bg-primary-600 text-white shadow-md shadow-primary-500/30 hover:bg-primary-700 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary-500/40 active:bg-primary-800 active:translate-y-0",
    secondary: "bg-white text-slate-700 border border-slate-200 shadow-sm hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 hover:-translate-y-0.5 active:bg-slate-100",
    danger: "bg-red-50 text-red-600 border border-red-200 shadow-sm hover:bg-red-100 hover:text-red-700 hover:border-red-300 hover:-translate-y-0.5 active:bg-red-200",
    success: "bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-sm hover:bg-emerald-100 hover:text-emerald-700 hover:border-emerald-300 hover:-translate-y-0.5 active:bg-emerald-200",
    ghost: "bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-900",
    subtle: "bg-primary-50 text-primary-700 border border-primary-100 hover:bg-primary-100 hover:border-primary-200",
  };

  const sizes = {
    xs: "px-3 py-1.5 text-xs",
    sm: "px-4 py-2 text-sm",
    md: "px-5 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  const isDisabled = disabled || loading;

  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${isDisabled ? 'opacity-60 cursor-not-allowed transform-none shadow-none' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon size={size === 'xs' ? 14 : size === 'sm' ? 16 : 18} />}
          {children}
          {Icon && iconPosition === 'right' && <Icon size={size === 'xs' ? 14 : size === 'sm' ? 16 : 18} />}
        </>
      )}
    </button>
  );
}
