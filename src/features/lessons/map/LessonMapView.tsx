/**
 * E6-02 — The lesson map (docs/design/03-*): units as banners, lessons as nodes on
 * a winding path, best stars under each node, the next lesson pulsing, and a
 * bottom sheet to start a lesson. All lessons are open.
 */
import { useCallback, useMemo, useRef, useState, type Ref } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ACCENT } from '@/components/instruments/accent'
import { Button } from '@/components/ui/Button'
import { Mascot } from '@/components/ui/Mascot'
import { BottomSheet } from '@/components/ui/Modal'
import { StarRating } from '@/components/ui/StarRating'
import { ChestIcon, NoteIcon, TrophyIcon } from '@/components/ui/icons'
import { lessonKey, useProgressStore } from '@/features/progress/progressStore'
import { ro, type InstrumentId } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { Course } from '../schema'
import { buildLessonMap, type MapNode, type MapUnit } from './lessonMap'
import { useMapScroll } from './useMapScroll'

/** How far the path winds to each side, in px. */
const WIND_PX = 72

export interface LessonMapViewProps {
  instrument: InstrumentId
  course: Course
}

export function LessonMapView({ instrument, course }: LessonMapViewProps) {
  const lessons = useProgressStore((s) => s.lessons)
  const model = useMemo(
    () =>
      buildLessonMap(course, (lessonId) => {
        const row = lessons[lessonKey(instrument, lessonId)]
        return row && { bestStars: row.bestStars, completed: row.completedAt !== null }
      }),
    [course, lessons, instrument],
  )
  const [openId, setOpenId] = useState<string>()
  const open = model.units.flatMap((u) => u.nodes).find((n) => n.lesson.id === openId)
  const close = useCallback(() => setOpenId(undefined), [])

  const nextRef = useRef<HTMLButtonElement>(null)
  useMapScroll(instrument, nextRef)

  if (model.units.length === 0) return <EmptyMap instrument={instrument} />

  return (
    <div className="flex flex-col gap-6 pt-2">
      {model.units.map((unit) => (
        <section key={unit.unit.id} aria-labelledby={`unit-${unit.unit.id}`}>
          <UnitBanner instrument={instrument} unit={unit} />
          <ol className="mt-6 flex flex-col gap-4">
            {unit.nodes.map((node) => (
              <li key={node.lesson.id}>
                <LessonNode
                  instrument={instrument}
                  node={node}
                  onOpen={setOpenId}
                  ref={node.status === 'next' ? nextRef : undefined}
                />
              </li>
            ))}
          </ol>
        </section>
      ))}
      <ExploreLink instrument={instrument} />
      {open && <LessonSheet instrument={instrument} node={open} onClose={close} />}
    </div>
  )
}

function UnitBanner({ instrument, unit }: { instrument: InstrumentId; unit: MapUnit }) {
  return (
    <header
      className={cn(
        'sticky top-2 z-10 rounded-lg border-b-4 border-ink/20 px-4 py-3 text-on-color',
        ACCENT[instrument].bg,
      )}
    >
      <p className="text-caption uppercase">
        {ro.lessonMap.unit(unit.number)}
        {unit.isLast && ` · ${ro.lessonMap.lastUnit}`}
      </p>
      <h2 id={`unit-${unit.unit.id}`} className="mt-0.5 text-subheading">
        {unit.unit.titleRo}
      </h2>
      <p className="text-small opacity-90">
        {ro.lessonMap.unitStats(unit.nodes.length, unit.stars, unit.maxStars)}
      </p>
    </header>
  )
}

interface LessonNodeProps {
  instrument: InstrumentId
  node: MapNode
  onOpen: (lessonId: string) => void
  ref?: Ref<HTMLButtonElement>
}

function LessonNode({ instrument, node, onOpen, ref }: LessonNodeProps) {
  const { lesson, status } = node
  const accent = ACCENT[instrument]
  const isNext = status === 'next'
  const special = lesson.kind !== 'normal'
  const kindLabel = ro.lessonMap.kind[lesson.kind]
  const label = ro.lessonMap.node(node.number, lesson.titleRo, node.stars)

  return (
    <div className="relative flex flex-col items-center">
      <div
        className="flex flex-col items-center"
        style={{ transform: `translateX(${node.offset * WIND_PX}px)` }}
      >
        {isNext && (
          <span
            className={cn(
              'mb-2 rounded-pill border-2 bg-surface-raised px-3 py-0.5 text-caption uppercase',
              accent.border,
              accent.text,
            )}
          >
            {ro.lessonMap.next}
          </span>
        )}
        <button
          ref={ref}
          type="button"
          data-status={status}
          data-kind={lesson.kind}
          aria-label={kindLabel ? `${kindLabel}. ${label}` : label}
          onClick={() => onOpen(lesson.id)}
          className={cn(
            'relative flex items-center justify-center rounded-pill outline-none',
            'transition-transform duration-75 active:translate-y-0.5',
            'focus-visible:ring-4 focus-visible:ring-primary-strong',
            isNext ? 'size-22' : 'size-18',
            lesson.kind === 'recap' && 'bg-transparent',
            lesson.kind === 'exam' &&
              'border-4 border-b-8 border-secondary bg-secondary-soft text-secondary-strong',
            lesson.kind === 'normal' &&
              (status === 'todo'
                ? cn('border-4 border-b-8 border-line bg-surface-raised', accent.text)
                : cn('border-b-8 border-ink/20 text-on-color', accent.bg)),
          )}
        >
          {isNext && (
            <span
              aria-hidden
              className={cn(
                'absolute -inset-3 rounded-pill border-4 animate-node-pulse',
                special ? 'border-secondary' : accent.border,
              )}
            />
          )}
          {lesson.kind === 'recap' ? (
            <ChestIcon size={isNext ? 80 : 68} />
          ) : lesson.kind === 'exam' ? (
            <TrophyIcon size={isNext ? 44 : 38} />
          ) : (
            <NoteIcon size={isNext ? 34 : 28} />
          )}
        </button>
        <StarRating value={node.stars} size="sm" className="mt-1" />
      </div>
      {isNext && (
        <Mascot
          mood="happy"
          size={64}
          className={cn(
            'pointer-events-none absolute top-1/2 -translate-y-1/2',
            node.offset > 0 ? 'left-2' : 'right-2',
          )}
        />
      )}
    </div>
  )
}

function LessonSheet({
  instrument,
  node,
  onClose,
}: {
  instrument: InstrumentId
  node: MapNode
  onClose: () => void
}) {
  const navigate = useNavigate()
  // Keeps ?demo (development) when opening a lesson.
  const { search } = useLocation()
  const { lesson } = node
  const accent = ACCENT[instrument]
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={lesson.titleRo}
      eyebrow={
        <span className={accent.text}>
          {ro.lessonMap.lessonEyebrow(node.number, ro.instruments[instrument])}
        </span>
      }
    >
      <div className={cn('flex flex-col gap-3 rounded-md p-4', accent.soft)}>
        <div>
          <h3 className={cn('text-body font-extrabold', accent.text)}>
            {ro.lessonMap.whatYouLearn}
          </h3>
          <p className="text-body">{lesson.summaryRo}</p>
        </div>
        {lesson.micExercise && (
          <div>
            <h3 className={cn('text-body font-extrabold', accent.text)}>
              {ro.lessonMap.micAtTheEnd}
            </h3>
            <p className="text-body">{lesson.micExercise.promptRo}</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-body text-ink-muted">{ro.lessonMap.bestResult}</span>
        <span className="flex items-center gap-2">
          <StarRating value={node.stars} size="sm" />
          {node.stars === 0 && (
            <span className="text-small font-extrabold">{ro.lessonMap.noStarsYet}</span>
          )}
        </span>
      </div>
      <Button
        block
        size="lg"
        className="mt-5"
        onClick={() => void navigate({ pathname: `/lesson/${instrument}/${lesson.id}`, search })}
      >
        {ro.common.start}
      </Button>
    </BottomSheet>
  )
}

function ExploreLink({ instrument }: { instrument: InstrumentId }) {
  return (
    <Link
      to={`/explore/${instrument}`}
      className="flex min-h-tap items-center justify-center rounded-lg border-2 border-b-4 border-line border-b-line-strong bg-surface-raised px-4 text-body font-extrabold text-primary"
    >
      {ro.explore.link[instrument]}
    </Link>
  )
}

function EmptyMap({ instrument }: { instrument: InstrumentId }) {
  return (
    <div className="flex flex-col items-center gap-4 pt-8 text-center">
      <Mascot mood="encouraging" size={120} />
      <h2 className="text-heading">{ro.lessonMap.emptyTitle}</h2>
      <p className="text-body text-ink-muted">{ro.lessonMap.emptyBody}</p>
      <div className="w-full">
        <ExploreLink instrument={instrument} />
      </div>
    </div>
  )
}
