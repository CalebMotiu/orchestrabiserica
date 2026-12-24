/**
 * E7-05 — A small half-circle gauge (docs/design/05 Tremolo — viteză și
 * regularitate): a needle from 0 to 1, coloured by level.
 */
import { cn } from '@/lib/cn'
import type { GaugeLevel } from '../tremoloModel'

const STROKE: Record<GaugeLevel | 'idle', string> = {
  good: 'stroke-success',
  close: 'stroke-warning',
  low: 'stroke-error',
  idle: 'stroke-line-strong',
}
const FILL: Record<GaugeLevel | 'idle', string> = {
  good: 'fill-success',
  close: 'fill-warning',
  low: 'fill-error',
  idle: 'fill-line-strong',
}
const TEXT: Record<GaugeLevel | 'idle', string> = {
  good: 'text-success-strong',
  close: 'text-warning-ink',
  low: 'text-error-strong',
  idle: 'text-ink-muted',
}

export interface LevelGaugeProps {
  label: string
  /** 0–1, or null before there is anything to show. */
  value: number | null
  level: GaugeLevel
  /** Text under the label: "Bună", "Aproape · 66%". */
  caption: string
}

export function LevelGauge({ label, value, level, caption }: LevelGaugeProps) {
  const tone = value === null ? 'idle' : level
  const cx = 60
  const cy = 60
  const r = 46
  const point = (v: number, radius: number) => {
    const a = Math.PI * (1 - v)
    return [cx + radius * Math.cos(a), cy - radius * Math.sin(a)] as const
  }
  const [nx, ny] = point(value ?? 0, r - 12)
  const [gx, gy] = point(0.8, r)
  return (
    <div className="flex flex-col items-center rounded-xl border-2 border-line bg-surface-raised p-3">
      <svg viewBox="0 0 120 70" className="w-full max-w-36" aria-hidden>
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          className="stroke-surface-sunken"
          strokeWidth={10}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M ${gx} ${gy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          className="stroke-success"
          strokeWidth={10}
          fill="none"
          strokeLinecap="round"
        />
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          className={cn(STROKE[tone], 'transition-all duration-150')}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r={6} className={FILL[tone]} />
      </svg>
      <p className="text-body font-extrabold">{label}</p>
      <p className={cn('text-small font-bold', TEXT[tone])} role="status">
        {caption}
      </p>
    </div>
  )
}
