export default function Card({
  children,
  className = '',
  highlight = false,
  padding = 'p-6',
}) {
  return (
    <div
      className={`rounded-xl border shadow-xs ${
        highlight
          ? 'border-[#B91C1C]/20 bg-[#FFF1F2]/60'
          : 'border-gray-200 bg-white'
      } ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
