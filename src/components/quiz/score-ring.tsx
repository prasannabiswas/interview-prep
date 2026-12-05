export function ScoreRing({ pct, correct, total }: { pct: number; correct: number; total: number }) {
  const circumference = 2 * Math.PI * 60;
  const dash = `${((circumference * pct) / 100).toFixed(1)} ${circumference.toFixed(1)}`;

  return (
    <div className="relative size-[148px] shrink-0">
      <svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label={`Score ${pct} percent`}>
        <circle cx="74" cy="74" r="60" fill="none" stroke="var(--secondary)" strokeWidth="12" />
        <circle
          cx="74"
          cy="74"
          r="60"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={dash}
          transform="rotate(-90 74 74)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[34px] leading-none font-bold">{pct}%</span>
        <span className="text-[12.5px] text-muted-foreground">
          {correct} / {total}
        </span>
      </div>
    </div>
  );
}
