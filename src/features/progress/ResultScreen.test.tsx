import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ro } from '@/i18n/ro'
import type { LessonResult } from './finishLesson'
import { ResultScreen } from './ResultScreen'
import { lessonXp } from './scoring'

function result(over: Partial<LessonResult> = {}): LessonResult {
  const stars = over.stars ?? 3
  const previousBest = over.previousBest ?? 0
  return {
    instrument: 'mandolin',
    lessonId: 'M12',
    stars,
    previousBest,
    bestStars: Math.max(stars, previousBest) as LessonResult['bestStars'],
    improved: stars > previousBest,
    firstCompletion: previousBest === 0,
    xp: lessonXp(stars, previousBest),
    accuracy: 0.96,
    streak: { streakCurrent: 1, streakBest: 1, lastActiveDate: '2026-12-16', increased: true },
    newBadges: [],
    ...over,
  }
}

function show(r: LessonResult, tip?: string) {
  const onRepeat = vi.fn()
  const onContinue = vi.fn()
  render(
    <ResultScreen
      result={r}
      lessonLabel={ro.result.lessonLabel(r.lessonId)}
      tip={tip}
      onRepeat={onRepeat}
      onContinue={onContinue}
    />,
  )
  return { onRepeat, onContinue }
}

it('3 stars: celebrating Figaro, title, XP and accuracy', () => {
  show(result())
  expect(screen.getByText(ro.result.lessonLabel('M12'))).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: ro.result.title[3] })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: ro.rewards.starsOf(3) })).toBeInTheDocument()
  expect(screen.getByAltText(ro.mascot.celebrating)).toBeInTheDocument()
  expect(screen.getByText(ro.rewards.xpGained(30))).toBeInTheDocument()
  expect(screen.getByText('96%')).toBeInTheDocument()
  expect(screen.getByText(ro.result.firstThreeStarsBonus(5))).toBeInTheDocument()
})

it('1 star: encouraging Figaro, message and tip', () => {
  show(result({ stars: 1, accuracy: 0.48 }), 'la Fa apasă căsuța 1 aproape de bară.')
  expect(screen.getByRole('heading', { name: ro.result.title[1] })).toBeInTheDocument()
  expect(screen.getByText(ro.result.message[1])).toBeInTheDocument()
  expect(screen.getByAltText(ro.mascot.encouraging)).toBeInTheDocument()
  expect(screen.getByText('48%')).toBeInTheDocument()
  expect(
    screen.getByText(ro.result.tip('la Fa apasă căsuța 1 aproape de bară.')),
  ).toBeInTheDocument()
})

it('2 stars: happy Figaro', () => {
  show(result({ stars: 2 }))
  expect(screen.getByAltText(ro.mascot.happy)).toBeInTheDocument()
})

it('no tip at 3 stars', () => {
  show(result(), 'ignored')
  expect(screen.queryByText(ro.result.tip('ignored'))).not.toBeInTheDocument()
})

it('a worse replay says the best result is kept', () => {
  show(result({ stars: 1, previousBest: 3 }))
  expect(screen.getByText(ro.result.keptBest(3))).toBeInTheDocument()
  expect(screen.queryByText(ro.result.newBest)).not.toBeInTheDocument()
})

it('a better replay announces a new best', () => {
  show(result({ stars: 2, previousBest: 1 }))
  expect(screen.getByText(ro.result.newBest)).toBeInTheDocument()
})

it('Repetă and Continuă call their handlers', async () => {
  const user = userEvent.setup()
  const { onRepeat, onContinue } = show(result())
  await user.click(screen.getByRole('button', { name: ro.result.repeat }))
  await user.click(screen.getByRole('button', { name: ro.result.continue }))
  expect(onRepeat).toHaveBeenCalledTimes(1)
  expect(onContinue).toHaveBeenCalledTimes(1)
})

it('announces a streak milestone', () => {
  show(
    result({
      streak: {
        streakCurrent: 7,
        streakBest: 7,
        lastActiveDate: '2026-12-16',
        increased: true,
        milestone: 7,
      },
    }),
  )
  expect(screen.getByText(ro.result.streakMilestone(7))).toBeInTheDocument()
})
