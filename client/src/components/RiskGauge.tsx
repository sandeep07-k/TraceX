import { riskColor } from '../lib/format';

interface RiskGaugeProps {
  score: number;
  level: string;
  size?: number;
}

export function RiskGauge({ score, level, size = 188 }: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const color = riskColor(level);
  const strokeWidth = 12;
  const radius = (size - strokeWidth * 2) / 2;
  const center = size / 2;

  // 240-degree sweep arc (from 150deg to 390deg)
  const startAngle = 150;
  const sweep = 240;
  const circumference = 2 * Math.PI * radius;
  const arcLength = (sweep / 360) * circumference;
  const filledLength = (clamped / 100) * arcLength;

  return (
    <div className="relative flex flex-col items-center justify-center" style={{ width: size, height: size * 0.86 }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        <defs>
          <filter id={`glow-${level}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g transform={`rotate(${startAngle} ${center} ${center})`}>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.14)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color.solid}
            strokeWidth={strokeWidth}
            strokeDasharray={`${filledLength} ${circumference}`}
            strokeLinecap="round"
            filter={`url(#glow-${level})`}
            style={{ transition: 'stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </g>
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center pt-3">
        <span className="font-mono text-4xl font-bold tracking-tight text-slate-50">
          {clamped}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">
          / 100 Risk
        </span>
        <span
          className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${color.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${color.dot}`} />
          {(level || 'UNKNOWN').toUpperCase()}
        </span>
      </div>
    </div>
  );
}
