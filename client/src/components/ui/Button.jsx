export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

  const variantClasses = {
    primary: 'bg-[#A6192E] text-white hover:bg-[#8B1325] shadow-xs',
    secondary:
      'border border-[#A6192E]/25 bg-[#FFF5F3] text-[#A6192E] hover:bg-[#FFE6E1] hover:border-[#A6192E]/40',
    outline:
      'border border-gray-300 bg-white text-[#202B35] hover:border-gray-400 hover:bg-gray-50',
    ghost: 'bg-transparent text-[#202B35] hover:bg-[#FFF5F3] hover:text-[#A6192E]',
  };

  const sizeClasses = {
    sm: 'px-3.5 py-2 text-xs sm:text-sm',
    md: 'px-4.5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-sm sm:text-base',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant] || variantClasses.primary} ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
