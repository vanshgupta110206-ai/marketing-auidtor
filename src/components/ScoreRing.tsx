import { getScoreInterpretation } from '../shared/scoring';

interface ScoreRingProps {
  score: number;
  label: string;
  size?: number;
  strokeWidth?: number;
  primary?: boolean;
  subtitle?: string;
}

export function ScoreRing({
  score,
  label,
  size = 116,
  strokeWidth = 9,
  primary = false,
  subtitle,
}: ScoreRingProps) {
  const band = getScoreInterpretation(score);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (band.score / 100) * circumference;

  const strokeColor = band.color;

  return (
    <div
      className={`rounded-xl p-5 flex flex-col items-center text-center h-full transition-colors ${
        primary
          ? 'bg-gradient-to-br from-[#4B084A]/70 via-[#281230] to-[#1A1321] border border-[#F6E8FF]/20'
          : 'glass-panel hover:border-[#F6E8FF]/20'
      }`}
    >
      <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${label}: ${band.score} out of 100, ${band.label}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(246, 232, 255, 0.10)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-semibold text-white tabular-nums leading-none">
            {band.score}
          </span>
          <span className="text-[11px] text-[#D8C7E8] mt-1 tabular-nums">/ 100</span>
        </div>
      </div>

      <h3 className="mt-4 text-sm font-semibold text-white leading-snug">{label}</h3>
      <div className="mt-auto pt-1.5 flex flex-col items-center">
        <p className="text-xs font-medium" style={{ color: strokeColor }}>
          {band.label}
        </p>
        {subtitle && <p className="mt-0.5 text-xs text-[#B5A4C5]">{subtitle}</p>}
      </div>
    </div>
  );
}
