/**
 * Reusable Dokinta brand emblem (`DokintaMark`) and horizontal lockup (`DokintaLogo`).
 * Uses `useId()` for unique SVG gradient IDs so multiple instances render cleanly on the same page.
 */
import { useId } from 'react';

type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const markSizeClasses: Record<LogoSize, string> = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
  xl: 'h-14 w-14',
};

const textSizeClasses: Record<LogoSize, string> = {
  xs: 'text-sm',
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-2xl',
};

/**
 * Standalone Dokinta vector brand mark ("D" clinical shield + medical cross + live-slot dot).
 */
export function DokintaMark({
  size = 'md',
  className = '',
}: {
  size?: LogoSize;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const bgId = `dokinta-bg-${uid}`;
  const dId = `dokinta-d-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${markSizeClasses[size]} ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86F2C2" />
          <stop offset="55%" stopColor="#5CE0AA" />
          <stop offset="100%" stopColor="#35BC88" />
        </linearGradient>
        <linearGradient id={dId} x1="17" y1="13" x2="50" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#193D32" />
          <stop offset="100%" stopColor="#0F2921" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="1.5"
      />
      <path
        d="M17.5 16.5C17.5 14.567 19.067 13 21 13H31.2C42.35 13 49.5 20.85 49.5 32C49.5 43.15 42.35 51 31.2 51H21C19.067 51 17.5 49.433 17.5 47.5V16.5Z"
        fill={`url(#${dId})`}
      />
      <rect x="30" y="23.25" width="5.2" height="17.5" rx="2.6" fill="#F5FFFA" />
      <rect x="23.85" y="29.4" width="17.5" height="5.2" rx="2.6" fill="#F5FFFA" />
      <circle cx="49" cy="15" r="4" fill="#F5FFFA" />
      <circle cx="49" cy="15" r="2.2" fill="#10B981" />
    </svg>
  );
}

/**
 * Horizontal Dokinta brand lockup combining `DokintaMark` with the `Dokinta` wordmark.
 */
export function DokintaLogo({
  size = 'md',
  showTagline = false,
}: {
  size?: LogoSize;
  showTagline?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <DokintaMark size={size} />
      <span className="flex flex-col leading-none">
        <span className={`font-bold tracking-tight text-foreground ${textSizeClasses[size]}`}>
          Dokinta
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Doctor Consultations
          </span>
        )}
      </span>
    </span>
  );
}
