import { useEffect } from 'react'
import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { BPM_MAX, BPM_MIN } from '@/audio/tempo'
import { BEATS_PER_MEASURE } from '@/audio/metronome'
import { Button } from '@/components/ui/Button'
import { BottomSheet } from '@/components/ui/Modal'
import { Slider } from '@/components/ui/Slider'
import { Toggle } from '@/components/ui/Toggle'
import { MetronomeIcon, MinusIcon, PlusIcon } from '@/components/ui/icons'
import { BeatDots } from './BeatDots'
import { CountInOverlay } from './CountInOverlay'
import { useMetronome, type UseMetronomeOptions } from './useMetronome'

export interface MetronomePanelProps extends UseMetronomeOptions {
  /** Placement of the floating button (default: bottom right, above a bottom bar). */
  className?: string
}

const STEP = 5

/**
 * E4-05 — Floating metronome: a round button (pulsing with the beat when on)
 * that opens the "Tempo și metronom" sheet (design 08). Reachable from lessons
 * and the score player. Stops the metronome when the screen closes.
 */
export function MetronomePanel({ className, ...options }: MetronomePanelProps) {
  const m = useMetronome(options)
  const { stop } = m

  useEffect(() => stop, [stop])

  return (
    <>
      <button
        type="button"
        onClick={m.openPanel}
        aria-label={m.running ? ro.metronome.openRunning(m.bpm) : ro.metronome.open}
        className={cn(
          'fixed right-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+5.5rem)] z-30',
          'flex size-14 flex-col items-center justify-center rounded-pill border-2 border-b-4 shadow-card',
          m.running
            ? 'border-primary-strong bg-primary text-on-color'
            : 'border-line border-b-line-strong bg-surface-raised text-primary',
          className,
        )}
      >
        <MetronomeIcon
          key={m.running ? m.beatCount : 'idle'}
          size={22}
          className={m.running && m.beat !== null ? 'motion-safe:animate-beat-pulse' : undefined}
        />
        <span className="text-[0.7rem] leading-none font-extrabold">{m.bpm}</span>
      </button>

      <BottomSheet open={m.panelOpen} onClose={m.closePanel} title={ro.metronome.title}>
        <div className="flex flex-col gap-4">
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => m.setBpm(m.bpm - STEP)}
              disabled={m.bpm <= BPM_MIN}
              aria-label={ro.metronome.slower}
              className="mb-7 flex size-tap shrink-0 items-center justify-center rounded-pill bg-surface-sunken text-primary disabled:opacity-40"
            >
              <MinusIcon />
            </button>
            <div className="flex-1">
              <Slider
                label={ro.metronome.tempo}
                value={m.bpm}
                min={BPM_MIN}
                max={BPM_MAX}
                onChange={m.setBpm}
                valueText={ro.metronome.bpm(m.bpm)}
                marks={ro.metronome.marks}
              />
            </div>
            <button
              type="button"
              onClick={() => m.setBpm(m.bpm + STEP)}
              disabled={m.bpm >= BPM_MAX}
              aria-label={ro.metronome.faster}
              className="mb-7 flex size-tap shrink-0 items-center justify-center rounded-pill bg-surface-sunken text-primary disabled:opacity-40"
            >
              <PlusIcon />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <BeatDots
              beatsPerMeasure={m.beatsPerMeasure}
              current={m.beat}
              accentFirst={m.accentFirst}
              pulseKey={m.beatCount}
            />
            <Button
              variant={m.running ? 'secondary' : 'primary'}
              onClick={() => {
                // Close the sheet so the child sees the 4-3-2-1.
                if (!m.running && m.countInOn) m.closePanel()
                void m.toggle()
              }}
            >
              {m.running ? ro.metronome.stop : ro.metronome.start}
            </Button>
          </div>

          <hr className="border-line" />

          <div
            role="group"
            aria-label={ro.metronome.beatsPerMeasure}
            className="flex flex-col gap-2"
          >
            <span className="text-body">{ro.metronome.beatsPerMeasure}</span>
            <div className="flex gap-2">
              {BEATS_PER_MEASURE.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={m.beatsPerMeasure === n}
                  onClick={() => m.setBeatsPerMeasure(n)}
                  className={cn(
                    'min-h-tap flex-1 rounded-lg border-2 text-body font-extrabold',
                    m.beatsPerMeasure === n
                      ? 'border-primary-strong bg-primary text-on-color'
                      : 'border-line bg-surface-raised text-ink',
                  )}
                >
                  {ro.metronome.meter(n)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Toggle label={ro.metronome.clicks} checked={m.clicksOn} onChange={m.setClicksOn} />
            <Toggle
              label={ro.metronome.countIn(m.beatsPerMeasure)}
              checked={m.countInOn}
              onChange={m.setCountInOn}
            />
            <Toggle
              label={ro.metronome.accent}
              checked={m.accentFirst}
              onChange={m.setAccentFirst}
            />
          </div>

          <Button block size="lg" onClick={m.closePanel}>
            {ro.metronome.done}
          </Button>
        </div>
      </BottomSheet>

      <CountInOverlay count={m.countIn} />
    </>
  )
}
