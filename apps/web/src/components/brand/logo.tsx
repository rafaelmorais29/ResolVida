import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-9 w-9', className)}
      aria-hidden="true"
    >
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="12" stroke="currentColor" strokeOpacity="0.18" />
      <path
        d="M12 27.5V13.2h7.3c3.8 0 6.2 2.1 6.2 5.4 0 2.4-1.3 4.1-3.5 4.9l4.4 4h-4.9l-4-3.7h-1.8v3.7H12Zm3.7-6.7h3.4c1.8 0 2.9-.8 2.9-2.2 0-1.4-1.1-2.2-2.9-2.2h-3.4v4.4Z"
        fill="currentColor"
      />
      <circle cx="30.5" cy="12.5" r="2" fill="var(--gold)" />
      <path d="M30.5 14.5v5.2" stroke="var(--gold)" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

export function Logo({
  href = '/',
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn('group inline-flex items-center gap-2.5 text-ink', className)}
      aria-label="ResolVida"
    >
      <LogoMark className="h-8 w-8 text-ink transition-transform duration-500 group-hover:rotate-[6deg]" />
      {!compact && (
        <span className="text-[19px] font-semibold tracking-[-0.03em]">
          Resol<span className="text-gold">Vida</span>
        </span>
      )}
    </Link>
  );
}
