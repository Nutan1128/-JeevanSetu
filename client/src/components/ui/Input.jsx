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
          className="block text-sm font-medium text-[#202B35]"
        >
          {label}
          {required && <span className="ml-1 text-[#D32F3A]" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#202B35] placeholder:text-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-[#A6192E]/25 ${
          error
            ? 'border-[#D32F3A] focus:border-[#D32F3A]'
            : 'border-gray-300 focus:border-[#A6192E]'
        } disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
        {...props}
      />
      {error && (
        <p role="alert" className="text-xs font-medium text-[#D32F3A]">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="text-xs text-gray-500">{helperText}</p>
      )}
    </div>
  );
}
