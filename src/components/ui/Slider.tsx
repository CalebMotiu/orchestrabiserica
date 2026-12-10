import { useId } from 'react'

export interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  /** Text shown next to the label, e.g. "80 BPM". */
  valueText?: string
  /** Labels under the track (e.g. Încet · Normal · Repede). */
  marks?: readonly string[]
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  valueText,
  marks,
}: SliderProps) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex items-baseline gap-2 text-body">
        {label}
        {valueText && <span className="text-subheading text-primary">{valueText}</span>}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ob-slider h-tap w-full cursor-pointer appearance-none bg-transparent"
        style={{ ['--ob-fill' as string]: `${pct}%` }}
      />
      {marks && (
        <div className="flex justify-between text-small text-ink-muted">
          {marks.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      )}
    </div>
  )
}
