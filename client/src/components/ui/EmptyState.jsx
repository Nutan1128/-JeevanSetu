import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No records available',
  description = 'There are currently no items to display here.',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-[#FAFAF7] px-6 py-12 text-center ${className}`}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF5F3] text-[#A6192E]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[#202B35]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-gray-600">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
