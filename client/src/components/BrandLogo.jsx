import { Link } from 'react-router-dom';

export default function BrandLogo({
  to = '/',
  onClick,
  size = 'md',
  showSubtitle = false,
  className = '',
}) {
  const iconBoxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const svgSize = size === 'sm' ? 'h-5 w-5' : 'h-5.5 w-5.5';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`group inline-flex items-center gap-2.5 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] ${className}`}
    >
      <span
        className={`flex shrink-0 items-center justify-center bg-[#A6192E] text-[#FFF5F3] shadow-xs transition-colors group-hover:bg-[#8B1325] ${iconBoxSize}`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={svgSize}
        >
          <path
            d="M16 5.5C16 5.5 10.2 12.1 10.2 16.5C10.2 19.7 12.8 22.3 16 22.3C19.2 22.3 21.8 19.7 21.8 16.5C21.8 12.1 16 5.5 16 5.5Z"
            fill="currentColor"
          />
          <path
            d="M6.5 25.2C9.2 22 12.5 20.5 16 20.5C19.5 20.5 22.8 22 25.5 25.2"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16.4" r="1.8" fill="#A6192E" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-tight text-[#202B35] ${textSize}`}>
          Jeevan<span className="text-[#A6192E]">Setu</span>
        </span>
        {showSubtitle ? (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
            Coordination Network
          </span>
        ) : null}
      </span>
    </Link>
  );
}
