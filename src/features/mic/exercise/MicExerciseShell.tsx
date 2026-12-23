/**
 * E7-03/05/07 — The frame every mic exercise shares (docs/design/05
 * Exercițiu la microfon): beat dots and tempo on top, the exercise, the live
 * "Te aud" card, and the bottom bar: tempo and "Pornește" before the run,
 * "Pauză" during it. The microphone explainer comes first (MicGate); "Nu
 * acum" / "Continuă fără verificare" let the lesson go on without it.
 */
import type { ReactNode } from 'react'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { MinusIcon, PauseIcon, PlusIcon, PlayIcon } from '@/components/ui/icons'
import type { TimeSignature } from '@/core/rhythm'
import { BeatDots } from '@/features/metronome/BeatDots'
import { CountInOverlay } from '@/features/metronome/CountInOverlay'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { ro } from '@/i18n/ro'
import { MicGate } from '../MicGate'
import { MicLevel } from '../MicLevel'
import { BPM_STEP, MIN_BPM, type MicRun } from './useMicRun'

export interface MicExerciseShellProps {
  run: MicRun
  /** The lesson's tempo (the most the kid can choose). */
  lessonBpm: number
  timeSig: TimeSignature
  /** What the mic hears, for the "Te aud" card. */
  heard?: string | null
  /** Extra controls before the start (practice mode). */
  options?: ReactNode
  /** Shown under the count-in number. */
  countInHint?: string
  /** Starts the run (default run.start); practice mode starts without the metronome. */
  onStart?: () => void
  /** Goes on without the mic: the step is passed, not scored. */
  onSkip(): void
  /** Hides the bottom bar (the result feedback is showing). */
  finished: boolean
  children: ReactNode
}

export function MicExerciseShell(props: MicExerciseShellProps) {
  return (
    <MicGate onSkip={props.onSkip}>
      <Shell {...props} />
    </MicGate>
  )
}

function Shell({
  run,
  lessonBpm,
  timeSig,
  heard,
  options,
  countInHint,
  onStart,
  finished,
  children,
}: MicExerciseShellProps) {
  const beat = useMetronomeStore((s) => s.beat)
  const beatCount = useMetronomeStore((s) => s.beatCount)
  const countIn = useMetronomeStore((s) => s.countIn)
  const active = run.phase === 'running' || run.phase === 'counting'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <BeatDots
          beatsPerMeasure={timeSig.beats}
          current={active ? beat : null}
          pulseKey={beatCount}
          size="sm"
        />
        <p className="text-small font-bold text-ink-muted">
          {ro.micExercise.tempo(run.bpm, `${timeSig.beats}/${timeSig.beatValue}`)}
        </p>
      </div>

      {children}

      <MicLevel heard={heard} />

      <CountInOverlay count={run.phase === 'counting' ? countIn : null} hint={countInHint} />

      {!finished && (
        <BottomCta>
          {active ? (
            <Button block size="lg" variant="secondary" onClick={run.stop}>
              <PauseIcon size={22} />
              {ro.micExercise.pause}
            </Button>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <Button
                  variant="secondary"
                  aria-label={ro.micExercise.slower}
                  disabled={run.bpm <= MIN_BPM}
                  onClick={() => run.setBpm(run.bpm - BPM_STEP)}
                >
                  <MinusIcon size={20} />
                </Button>
                <p className="text-body font-bold" aria-live="polite">
                  {ro.micExercise.tempoLabel(run.bpm, lessonBpm)}
                </p>
                <Button
                  variant="secondary"
                  aria-label={ro.micExercise.faster}
                  disabled={run.bpm >= lessonBpm}
                  onClick={() => run.setBpm(run.bpm + BPM_STEP)}
                >
                  <PlusIcon size={20} />
                </Button>
              </div>
              {options}
              <Button block size="lg" onClick={onStart ?? (() => void run.start())}>
                <PlayIcon size={20} />
                {ro.micExercise.start}
              </Button>
            </>
          )}
        </BottomCta>
      )}
    </div>
  )
}
