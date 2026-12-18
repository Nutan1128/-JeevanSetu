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
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

  const variantClasses = {
    primary: 'bg-[#B91C1C] text-white hover:bg-[#991B1B] shadow-xs',
    secondary:
      'border border-[#B91C1C]/30 bg-[#FFF1F2] text-[#B91C1C] hover:bg-[#FFE4E6]',
    outline:
      'border border-gray-300 bg-white text-[#1F2937] hover:bg-gray-50',
    ghost: 'bg-transparent text-[#1F2937] hover:bg-[#FFF1F2] hover:text-[#B91C1C]',
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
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
