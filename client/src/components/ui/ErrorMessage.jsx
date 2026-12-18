import { AlertCircle } from 'lucide-react';

export default function ErrorMessage({
  title = 'Something went wrong',
  message,
  onRetry,
  className = '',
}) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border border-[#DC2626]/25 bg-[#FFF1F2] p-4 text-sm text-[#1F2937] ${className}`}
    >
      <AlertCircle
        className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]"
        aria-hidden="true"
      />
      <div className="flex-1 space-y-1">
        <p className="font-semibold text-[#B91C1C]">{title}</p>
        <p className="text-gray-700">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center text-xs font-semibold text-[#B91C1C] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
