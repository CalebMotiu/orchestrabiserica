/**
 * Development-only page for E5-03: simulate finishing a lesson and see the real
 * result screen. "Finish" really saves (stars, XP) through the stores, so home and
 * the lesson map update; "Preview only" shows the screen without saving.
 * Labels are developer-facing English.
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { nextLessonId } from '@/content/instruments'
import { finishLesson, type LessonResult } from '@/features/progress/finishLesson'
import { ResultScreen } from '@/features/progress/ResultScreen'
import { useBestStars } from '@/features/progress/progressStore'
import { lessonStars, lessonXp, resultAccuracy } from '@/features/progress/scoring'
import { useStatsStore } from '@/features/progress/statsStore'
import { applyActivity } from '@/features/progress/streak'
import { addDays, dateParts, localDateKey, type DateKey } from '@/lib/localDate'
import { useToday } from '@/lib/useToday'
import { ro } from '@/i18n/ro'

type Fretted = 'mandolin' | 'guitar'

/** 12:00 local time on a day. */
function noonOf(key: DateKey): number {
  const { year, month, day } = dateParts(key)
  return new Date(year, month, day, 12).getTime()
}

export function Component() {
  const navigate = useNavigate()
  const today = useToday()
  const [instrument, setInstrument] = useState<Fretted>('mandolin')
  const [lessonId, setLessonId] = useState('M1')
  const [hasMic, setHasMic] = useState(true)
  const [micStars, setMicStars] = useState(3)
  const [micAccuracy, setMicAccuracy] = useState(95)
  const [interactive, setInteractive] = useState(100)
  const [tip, setTip] = useState('')
  /** Shifts the simulated finish time by whole days, to test the streak. */
  const [dayOffset, setDayOffset] = useState(0)
  const [result, setResult] = useState<LessonResult | null>(null)
  const best = useBestStars(instrument, lessonId)
  const stats = useStatsStore()
  const xpTotal = stats.xpTotal

  const input = {
    instrument,
    lessonId,
    micStars: hasMic ? micStars : null,
    micAccuracy: hasMic ? micAccuracy / 100 : null,
    interactiveAccuracy: interactive / 100,
    at: noonOf(addDays(today, dayOffset)),
  }

  const finish = async () => setResult(await finishLesson(input))

  const preview = () => {
    const stars = lessonStars(input)
    setResult({
      instrument,
      lessonId,
      stars,
      previousBest: best,
      bestStars: Math.max(best, stars) as LessonResult['bestStars'],
      improved: stars > best,
      firstCompletion: best === 0,
      xp: lessonXp(stars, best),
      accuracy: resultAccuracy(input.interactiveAccuracy, input.micAccuracy),
      streak: { ...applyActivity(stats, localDateKey(input.at)), increased: false },
      newBadges: [],
    })
  }

  if (result) {
    return (
      <ResultScreen
        result={result}
        lessonLabel={ro.result.lessonLabel(result.lessonId)}
        tip={tip || undefined}
        onRepeat={() => setResult(null)}
        onContinue={() => {
          const next = nextLessonId(result.instrument, result.lessonId)
          setResult(null)
          if (next) setLessonId(next)
          else navigate(`/instrument/${result.instrument}`)
        }}
      />
    )
  }

  const field = 'flex items-center justify-between gap-3 text-body'
  const input_ = 'w-28 rounded-md border-2 border-line px-2 py-1'

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-title">Result screen (dev)</h1>
      <p className="text-small text-ink-muted">
        Current best for {lessonId}: {best} ★ · total XP {xpTotal} ·{' '}
        <Link to="/" className="text-primary underline">
          home
        </Link>{' '}
        ·{' '}
        <Link to={`/instrument/${instrument}`} className="text-primary underline">
          map
        </Link>
      </p>
      <Card className="flex flex-col gap-3 p-4">
        <label className={field}>
          Instrument
          <select
            className={input_}
            value={instrument}
            onChange={(e) => {
              const id = e.target.value as Fretted
              setInstrument(id)
              setLessonId(id === 'mandolin' ? 'M1' : 'C1')
            }}
          >
            <option value="mandolin">mandolin</option>
            <option value="guitar">guitar</option>
          </select>
        </label>
        <label className={field}>
          Lesson id
          <input
            className={input_}
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
          />
        </label>
        <label className={field}>
          Has mic exercise
          <input type="checkbox" checked={hasMic} onChange={(e) => setHasMic(e.target.checked)} />
        </label>
        {hasMic && (
          <>
            <label className={field}>
              Mic stars (0–3)
              <input
                className={input_}
                type="number"
                min={0}
                max={3}
                value={micStars}
                onChange={(e) => setMicStars(Number(e.target.value))}
              />
            </label>
            <label className={field}>
              Mic accuracy %
              <input
                className={input_}
                type="number"
                min={0}
                max={100}
                value={micAccuracy}
                onChange={(e) => setMicAccuracy(Number(e.target.value))}
              />
            </label>
          </>
        )}
        <label className={field}>
          Interactive accuracy %
          <input
            className={input_}
            type="number"
            min={0}
            max={100}
            value={interactive}
            onChange={(e) => setInteractive(Number(e.target.value))}
          />
        </label>
        <label className={field}>
          Finish date offset (days, +1 = tomorrow)
          <input
            className={input_}
            type="number"
            value={dayOffset}
            onChange={(e) => setDayOffset(Number(e.target.value))}
          />
        </label>
        <p className="text-small text-ink-muted">
          Finishes on {localDateKey(input.at)} · streak {stats.streakCurrent} (best{' '}
          {stats.streakBest}, last {stats.lastActiveDate ?? '—'}) ·{' '}
          <Link to="/streak" className="text-primary underline">
            streak screen
          </Link>
        </p>
        <label className={field}>
          Tip (optional)
          <input className={input_} value={tip} onChange={(e) => setTip(e.target.value)} />
        </label>
        <p className="text-small text-ink-muted">
          Would score {lessonStars(input)} ★, {lessonXp(lessonStars(input), best).total} XP
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={preview}>
            Preview only
          </Button>
          <Button className="flex-1" onClick={() => void finish()}>
            Finish (saves)
          </Button>
        </div>
      </Card>
    </div>
  )
}
