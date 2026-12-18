import { useId } from 'react';

export default function Input({
  label,
  id,
  error,
  helperText,
  className = '',
  required = false,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[#1F2937]"
        >
          {label}
          {required && <span className="ml-1 text-[#DC2626]" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30 ${
          error
            ? 'border-[#DC2626] focus:border-[#DC2626]'
            : 'border-gray-300 focus:border-[#B91C1C]'
        } disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
        {...props}
      />
      {error && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="text-xs text-gray-500">{helperText}</p>
      )}
    </div>
  );
}
