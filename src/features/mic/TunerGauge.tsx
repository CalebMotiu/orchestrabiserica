/**
 * E7-02 — Semicircle tuner gauge: ticks every 10 cents, a green zone of ± 5
 * cents and the needle. Shared by the /tuner screen and the M2 tuning step.
 */
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { IN_TUNE_CENTS } from './tuner'

export function TunerGauge({
  needle,
  active,
  ok,
}: {
  needle: number
  active: boolean
  ok: boolean
}) {
  const SPAN = 70 // degrees each side of straight up
  const cx = 120
  const cy = 120
  const r = 96
  const point = (deg: number, radius: number) => {
    const a = ((deg - 90) * Math.PI) / 180
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)] as const
  }
  const arc = (from: number, to: number, radius: number) => {
    const [x1, y1] = point(from, radius)
    const [x2, y2] = point(to, radius)
    return `M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`
  }
  const greenDeg = (IN_TUNE_CENTS / 50) * SPAN
  const [nx, ny] = point(needle * SPAN, r - 14)
  const tone = !active ? 'idle' : ok ? 'ok' : 'off'
  const stroke = { idle: 'stroke-line-strong', ok: 'stroke-success', off: 'stroke-warning' }[tone]
  const fill = { idle: 'fill-line-strong', ok: 'fill-success', off: 'fill-warning' }[tone]
  return (
    <svg
      viewBox="0 0 240 140"
      className="mx-auto w-full max-w-72"
      role="img"
      aria-label={ro.tuner.needle(Math.round(needle * 50))}
    >
      <path
        d={arc(-SPAN, SPAN, r)}
        className="stroke-surface-sunken"
        strokeWidth={14}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={arc(-greenDeg, greenDeg, r)}
        className={ok && active ? 'stroke-success' : 'stroke-success-soft'}
        strokeWidth={14}
        fill="none"
        strokeLinecap="round"
      />
      {Array.from({ length: 11 }, (_, i) => {
        const deg = -SPAN + (i * 2 * SPAN) / 10
        const [x1, y1] = point(deg, r - 20)
        const [x2, y2] = point(deg, r - (i % 5 === 0 ? 30 : 26))
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            className="stroke-ink-muted"
            strokeWidth={2}
          />
        )
      })}
      <line
        x1={cx}
        y1={cy}
        x2={nx}
        y2={ny}
        className={cn(stroke, 'transition-all duration-100')}
        strokeWidth={5}
        strokeLinecap="round"
        data-testid="needle"
      />
      <circle cx={cx} cy={cy} r={8} className={fill} />
    </svg>
  )
}
