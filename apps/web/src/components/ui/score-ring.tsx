import { cn, scoreTone } from '@/lib/utils';

export function ScoreRing({
  score,
  size = 116,
  stroke = 8,
  showLabel = true,
  className,
}: {
  score: number;
  size?: number;
  stroke?: number;
  showLabel?: boolean;
  className?: string;
}) {
  const normalized = Math.min(100, Math.max(0, score));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (normalized / 100) * circumference;
  const tone = scoreTone(normalized);

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--line) / 0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      {showLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl leading-none tracking-[-0.02em]">
            {Math.round(normalized)}
          </span>
          <span className={cn('mt-1 text-[9px] font-semibold uppercase tracking-[0.16em]', tone.color)}>
            {tone.label}
          </span>
        </div>
      )}
    </div>
  );
}

export function MiniScore({ value, label }: { value: number; label: string }) {
  const tone = scoreTone(value);
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-1.5 w-14 overflow-hidden rounded-full bg-line/10">
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${value}%`, backgroundColor: tone.stroke }}
        />
      </div>
      <span className="text-xs text-muted">{label}</span>
      <span className={cn('ml-auto text-xs font-semibold', tone.color)}>{Math.round(value)}</span>
    </div>
  );
}
