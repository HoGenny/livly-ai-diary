// 금색 선 아이콘 (하단 내비·사이드 버튼용)
type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const IconCare = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base}>
    <path d="M16 26s-9-5.6-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.4-9 12-9 12Z" />
    <path d="M12 15.5c1.2 1.6 2.6 2.4 4 2.4s2.8-.8 4-2.4" />
  </svg>
);

export const IconBook = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base}>
    <path d="M5 7c4-1.6 8-1.2 11 1 3-2.2 7-2.6 11-1v18c-4-1.6-8-1.2-11 1-3-2.2-7-2.6-11-1Z" />
    <path d="M16 8v18" />
    <path d="M9 12h4M9 16h4M19 12h4M19 16h4" />
  </svg>
);

export const IconPaw = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base}>
    <path d="M16 17c-4.2 0-7.5 4-7.5 6.6 0 2 1.8 2.6 3.6 2.2 1.6-.3 2.6-.8 3.9-.8s2.3.5 3.9.8c1.8.4 3.6-.2 3.6-2.2C23.5 21 20.2 17 16 17Z" />
    <ellipse cx="9" cy="12.5" rx="2.2" ry="2.8" />
    <ellipse cx="13.4" cy="8.4" rx="2.2" ry="2.8" />
    <ellipse cx="18.6" cy="8.4" rx="2.2" ry="2.8" />
    <ellipse cx="23" cy="12.5" rx="2.2" ry="2.8" />
  </svg>
);

export const IconScale = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base}>
    <path d="M16 5v21M10 26h12M7 9h18" />
    <path d="M7 9l-4 8a4 4 0 0 0 8 0Z M25 9l-4 8a4 4 0 0 0 8 0Z" />
  </svg>
);

export const IconGrid = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} fill="currentColor">
    {[8, 16, 24].flatMap((y) => [8, 16, 24].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" />))}
  </svg>
);

export const IconRadar = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base}>
    <path d="M16 4l11 8-4.2 13H9.2L5 12Z" />
    <path d="M16 10l5 4-2 6h-6l-2-6Z" />
  </svg>
);

export const IconScroll = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base}>
    <path d="M9 6h15a3 3 0 0 1 0 6h-2v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-2h12v2a3 3 0 0 0 3 3" />
    <path d="M9 6a3 3 0 0 0-3 3v13M11 14h7M11 18h7" />
  </svg>
);

export const IconClose = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} {...base} strokeWidth={2.4}>
    <path d="M10 10l12 12M22 10L10 22" />
  </svg>
);
