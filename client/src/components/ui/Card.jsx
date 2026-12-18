export default function Card({
  children,
  className = '',
  highlight = false,
  padding = 'p-6',
}) {
  return (
    <div
      className={`rounded-2xl border shadow-[0_1px_3px_rgba(32,43,53,0.05)] ${
        highlight
          ? 'border-[#A6192E]/18 bg-[#FFF5F3]'
          : 'border-gray-200/90 bg-white'
      } ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
