import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({
  label = 'Loading...',
  size = 'md',
  className = '',
}) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center justify-center gap-2.5 text-sm text-[#202B35] ${className}`}
    >
      <Loader2
        className={`animate-spin text-[#A6192E] ${sizeClasses[size] || sizeClasses.md}`}
        aria-hidden="true"
      />
      {label && <span>{label}</span>}
    </div>
  );
}
