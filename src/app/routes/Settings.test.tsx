import 'fake-indexeddb/auto'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { exportBackup } from '@/features/progress/backup'
import { useBadgesStore } from '@/features/progress/badgesStore'
import { hydrateStores, reloadStores } from '@/features/progress/hydrate'
import { useProgressStore, bestStarsOf } from '@/features/progress/progressStore'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { useStatsStore } from '@/features/progress/statsStore'
import { ro } from '@/i18n/ro'
import { saveTextFile } from '@/lib/saveFile'
import { renderRoute } from '@/test/renderRoute'
import { micLevelLabel } from './Settings'

vi.mock('@/audio/engine', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/audio/engine')>()),
  previewClick: vi.fn(async () => {}),
}))
vi.mock('@/lib/saveFile', () => ({ saveTextFile: vi.fn(async () => 'downloaded') }))

beforeEach(async () => {
  await repo.clearProgress()
  await db.settings.clear()
  await repo.recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 3, at: 1 })
  await repo.addXp(40)
  await repo.awardBadge('prima-lectie', 1)
  await hydrateStores()
  await reloadStores()
  vi.mocked(saveTextFile).mockClear()
})

afterAll(async () => {
  await db.delete()
})

async function open() {
  const user = userEvent.setup()
  renderRoute('/settings')
  await screen.findByRole('heading', { name: ro.settings.title, level: 1 })
  return user
}

function jsonFile(text: string, name = 'progres.json') {
  return new File([text], name, { type: 'application/json' })
}

it('changes the volume and saves it', async () => {
  await open()
  const slider = screen.getByRole('slider', { name: new RegExp(ro.settings.volume) })
  const { fireEvent } = await import('@testing-library/react')
  fireEvent.change(slider, { target: { value: '30' } })
  await waitFor(() => expect(useSettingsStore.getState().volume).toBe(0.3))
  expect(screen.getByText(ro.settings.percent(0.3))).toBeInTheDocument()
  await waitFor(async () => expect(await repo.getSetting('volume')).toBe(0.3))
})

it('picks a metronome sound and previews it', async () => {
  const { previewClick } = await import('@/audio/engine')
  const user = await open()
  const group = screen.getByRole('radiogroup', { name: ro.settings.metronomeSound })
  expect(within(group).getByRole('radio', { name: ro.settings.metronomeSounds.wood })).toBeChecked()
  await user.click(within(group).getByRole('radio', { name: ro.settings.metronomeSounds.bell }))
  expect(useSettingsStore.getState().metronomeSound).toBe('bell')
  expect(previewClick).toHaveBeenCalledWith('bell')
  await waitFor(async () => expect(await repo.getSetting('metronomeSound')).toBe('bell'))
})

it('shows the mic sensitivity level in words', async () => {
  await open()
  expect(
    screen.getByRole('slider', { name: new RegExp(ro.settings.micSensitivity) }),
  ).toHaveAttribute('aria-valuetext', ro.settings.micLevels[1])
  expect([0, 0.3, 0.5, 0.65, 0.7, 1].map(micLevelLabel)).toEqual([
    'Scăzută',
    'Scăzută',
    'Medie',
    'Medie',
    'Ridicată',
    'Ridicată',
  ])
})

it('exports the progress file', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: ro.settings.export }))
  await waitFor(() => expect(saveTextFile).toHaveBeenCalledTimes(1))
  const [name, text] = vi.mocked(saveTextFile).mock.calls[0]!
  expect(name).toMatch(/^orchestrabiserica-progres-\d{4}-\d{2}-\d{2}\.json$/)
  expect(JSON.parse(text).data.stats.xpTotal).toBe(40)
  expect(await screen.findByText(ro.settings.exported)).toBeInTheDocument()
})

it('an invalid file shows a friendly error and changes nothing', async () => {
  const user = await open()
  await user.upload(screen.getByTestId('import-file'), jsonFile('not json at all'))
  expect(await screen.findByText(ro.settings.importErrors.notJson)).toBeInTheDocument()
  await user.upload(
    screen.getByTestId('import-file'),
    jsonFile(JSON.stringify({ app: 'OrchestraBiserica', format: 1, data: {} })),
  )
  expect(await screen.findByText(ro.settings.importErrors.invalid)).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(useStatsStore.getState().xpTotal).toBe(40)
})

it('import asks first, then replaces progress and updates the app', async () => {
  // A file from "another phone": guitar progress only.
  await repo.clearProgress()
  await repo.recordLessonAttempt({ instrument: 'guitar', lessonId: 'C4', stars: 2, at: 5 })
  await repo.addXp(120)
  await repo.awardBadge('primul-acord', 5)
  const otherPhone = await exportBackup()
  await repo.clearProgress()
  await repo.recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 3, at: 1 })
  await repo.addXp(40)
  await reloadStores()

  const user = await open()
  await user.upload(screen.getByTestId('import-file'), jsonFile(otherPhone))
  const dialog = await screen.findByRole('dialog', { name: ro.settings.importConfirmTitle })
  expect(dialog).toHaveTextContent(ro.settings.importConfirmText(1, 120, 1))

  await user.click(within(dialog).getByRole('button', { name: ro.settings.importConfirm }))
  expect(await screen.findByText(ro.settings.imported)).toBeInTheDocument()
  expect(useStatsStore.getState().xpTotal).toBe(120)
  const lessons = useProgressStore.getState().lessons
  expect(bestStarsOf(lessons, 'guitar', 'C4')).toBe(2)
  expect(bestStarsOf(lessons, 'mandolin', 'M1')).toBe(0)
  expect(Object.keys(useBadgesStore.getState().earned)).toEqual(['primul-acord'])
})

it('cancelling the import keeps the progress', async () => {
  const text = await exportBackup()
  const user = await open()
  await user.upload(screen.getByTestId('import-file'), jsonFile(text))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: ro.settings.cancel }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(useStatsStore.getState().xpTotal).toBe(40)
})

it('reset needs two confirmations', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: ro.settings.reset }))
  const first = await screen.findByRole('dialog', { name: ro.settings.resetTitle })
  expect(first).toHaveTextContent(ro.settings.resetText)
  await user.click(within(first).getByRole('button', { name: ro.settings.resetConfirm }))

  const second = await screen.findByRole('dialog', { name: ro.settings.resetFinalTitle })
  expect(useStatsStore.getState().xpTotal).toBe(40) // nothing deleted yet
  await user.click(within(second).getByRole('button', { name: ro.settings.resetFinalConfirm }))

  expect(await screen.findByText(ro.settings.resetDone)).toBeInTheDocument()
  expect(useStatsStore.getState().xpTotal).toBe(0)
  expect(useProgressStore.getState().lessons).toEqual({})
  expect(useBadgesStore.getState().earned).toEqual({})
  expect(await repo.listLessonProgress()).toEqual([])
})

it('reset can be cancelled at either step', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: ro.settings.reset }))
  await user.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: ro.settings.cancel }),
  )
  await user.click(screen.getByRole('button', { name: ro.settings.reset }))
  await user.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: ro.settings.resetConfirm,
    }),
  )
  await user.click(
    within(await screen.findByRole('dialog', { name: ro.settings.resetFinalTitle })).getByRole(
      'button',
      { name: ro.settings.cancel },
    ),
  )
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(useStatsStore.getState().xpTotal).toBe(40)
})

it('shows the app version', async () => {
  await open()
  expect(screen.getByText(ro.settings.version(__APP_VERSION__))).toBeInTheDocument()
  expect(__APP_VERSION__).toMatch(/^\d+\.\d+\.\d+/)
})

it('switches the answer sounds and vibrations off and on, and saves them (E11-04)', async () => {
  const user = await open()
  const sounds = screen.getByRole('switch', { name: ro.settings.feedbackSounds })
  const haptics = screen.getByRole('switch', { name: ro.settings.haptics })
  expect(sounds).toBeChecked()
  expect(haptics).toBeChecked()
  await user.click(sounds)
  await user.click(haptics)
  expect(useSettingsStore.getState()).toMatchObject({ feedbackSounds: false, haptics: false })
  await waitFor(async () => expect(await repo.getSetting('feedbackSounds')).toBe(false))
  await user.click(sounds)
  expect(useSettingsStore.getState().feedbackSounds).toBe(true)
})
