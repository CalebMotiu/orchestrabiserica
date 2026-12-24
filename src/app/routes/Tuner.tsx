/**
 * E7-02 — /tuner (docs/design/05 Acordor): choose the instrument, pluck a
 * string; the needle shows ± 50 cents and turns green within ± 5 cents. Auto
 * finds the string being plucked; tapping a string button plays its note and
 * makes it the target.
 */
import { useState } from 'react'
import { playNote } from '@/audio/engine'
import { ACCENT } from '@/components/instruments/accent'
import { Toggle } from '@/components/ui/Toggle'
import { CheckIcon } from '@/components/ui/icons'
import {
  getInstrumentConfig,
  stringLabelRo,
  stringNameRo,
  type FrettedInstrumentId,
} from '@/core/instruments'
import { MicGate } from '@/features/mic/MicGate'
import { MicLevel } from '@/features/mic/MicLevel'
import { TunerGauge as Gauge } from '@/features/mic/TunerGauge'
import { tunerReading } from '@/features/mic/tuner'
import { useHeldPitch } from '@/features/mic/useMic'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'

const TUNER_INSTRUMENTS = ['mandolin', 'guitar'] as const
/** The needle stays on the last note this long after the string stops ringing. */
const HOLD_SECONDS = 1.5

export function Component() {
  const [instrument, setInstrument] = useState<FrettedInstrumentId>('mandolin')
  const [auto, setAuto] = useState(true)
  const [chosen, setChosen] = useState<number | null>(null)

  const choose = (id: FrettedInstrumentId) => {
    setInstrument(id)
    setChosen(null)
  }

  return (
    <div className="flex flex-col gap-4 pt-2 pb-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-title">{ro.pages.tuner}</h1>
        <div className="w-32">
          <Toggle
            label={ro.tuner.auto}
            checked={auto}
            onChange={(on) => {
              setAuto(on)
              if (on) setChosen(null)
            }}
          />
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label={ro.tuner.instrument}
        className="flex rounded-lg bg-surface-sunken p-1"
      >
        {TUNER_INSTRUMENTS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={instrument === id}
            onClick={() => choose(id)}
            className={cn(
              'min-h-tap flex-1 rounded-md text-body font-extrabold',
              instrument === id
                ? `bg-surface-raised shadow-card ${ACCENT[id].text}`
                : 'text-ink-muted',
            )}
          >
            {ro.instruments[id]}
          </button>
        ))}
      </div>

      <MicGate layout="page">
        <TunerPanel
          key={instrument}
          instrument={instrument}
          chosen={auto ? null : chosen}
          onChoose={(string) => {
            setAuto(false)
            setChosen(string)
          }}
        />
      </MicGate>
    </div>
  )
}

function TunerPanel({
  instrument,
  chosen,
  onChoose,
}: {
  instrument: FrettedInstrumentId
  chosen: number | null
  onChoose(string: number): void
}) {
  const config = getInstrumentConfig(instrument)
  const pitch = useHeldPitch(HOLD_SECONDS)
  const shown = pitch?.hz ? { reading: tunerReading(pitch.hz, config, chosen), hz: pitch.hz } : null

  const target = shown?.reading.string ?? chosen
  const cents = shown ? Math.round(shown.reading.cents) : 0
  const state = shown?.reading.state

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border-2 border-line bg-surface-raised p-4 shadow-card">
        <div className="flex justify-between text-caption text-ink-muted uppercase">
          <span>{ro.tuner.tooLow}</span>
          <span>{ro.tuner.tooHigh}</span>
        </div>
        <Gauge needle={shown?.reading.needle ?? 0} active={shown !== null} ok={state === 'ok'} />
        <p
          className={cn(
            'text-center text-[4rem] leading-none font-extrabold',
            !shown ? 'text-ink-muted' : state === 'ok' ? 'text-success-strong' : 'text-warning-ink',
          )}
          data-testid="tuner-note"
        >
          {target !== null && target !== undefined ? stringNameRo(target, config) : '–'}
        </p>
        <p className="mt-2 text-center text-body font-bold text-ink-muted" aria-live="polite">
          {shown ? ro.tuner.reading(shown.hz, cents) : ro.tuner.waiting}
        </p>
        <div className="mt-3 flex min-h-9 justify-center">
          {shown && state === 'ok' && (
            <span className="flex items-center gap-1 rounded-pill bg-success-soft px-4 py-1 font-extrabold text-success-strong">
              <CheckIcon size={18} />
              {ro.tuner.inTune}
            </span>
          )}
          {shown && state !== 'ok' && (
            <span className="rounded-pill bg-warning-soft px-4 py-1 text-small font-extrabold text-warning-ink">
              {state === 'low' ? ro.tuner.lowHint : ro.tuner.highHint}
            </span>
          )}
        </div>
      </section>

      <div>
        <p className="mb-2 text-caption text-ink-muted uppercase">{ro.tuner.strings}</p>
        <div className="flex gap-2">
          {config.strings.map((open, string) => {
            const current = target === string
            const tuned = current && state === 'ok'
            return (
              <button
                key={string}
                type="button"
                aria-pressed={chosen === string}
                aria-label={ro.tuner.stringButton(stringLabelRo(string, config))}
                onClick={() => {
                  onChoose(string)
                  void playNote(open, 1.5)
                }}
                className={cn(
                  'min-h-button flex-1 rounded-md border-2 border-b-4 text-body-lg font-extrabold',
                  tuned
                    ? 'border-success-strong bg-success text-on-color'
                    : current
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface-raised text-ink',
                )}
              >
                {stringNameRo(string, config)}
              </button>
            )
          })}
        </div>
      </div>

      <MicLevel heard={null} />
    </div>
  )
}
