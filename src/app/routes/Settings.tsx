/**
 * E5-06 — Settings (docs/design/09-settings): volume, metronome sound, mic
 * sensitivity; export / import / reset progress; app version.
 */
import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { CLICK_SOUND_IDS } from '@/audio/click'
import { previewClick } from '@/audio/engine'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Slider } from '@/components/ui/Slider'
import { Toggle } from '@/components/ui/Toggle'
import { Toast } from '@/components/ui/Toast'
import { ChevronRightIcon, DownloadIcon, TrashIcon, UploadIcon } from '@/components/ui/icons'
import {
  backupFileName,
  backupSummary,
  exportBackup,
  importBackup,
  parseBackup,
  type BackupError,
  type BackupFile,
} from '@/features/progress/backup'
import { reloadStores } from '@/features/progress/hydrate'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { InstallHelp } from '@/features/pwa/InstallHelp'
import { useInstallState } from '@/features/pwa/install'
import { LatencyCalibration } from '@/features/mic/LatencyCalibration'
import * as repo from '@/db/repo'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { saveTextFile } from '@/lib/saveFile'

type Notice = { tone: 'success' | 'error'; message: string }

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-caption text-ink-muted uppercase">{title}</h2>
      <Card className="flex flex-col gap-4 p-4">{children}</Card>
    </section>
  )
}

/** 0–1 sensitivity → Scăzută / Medie / Ridicată. */
export function micLevelLabel(value: number): string {
  const [low, mid, high] = ro.settings.micLevels
  return value < 1 / 3 ? low : value <= 2 / 3 ? mid : high
}

export function Component() {
  const volume = useSettingsStore((s) => s.volume)
  const metronomeSound = useSettingsStore((s) => s.metronomeSound)
  const micSensitivity = useSettingsStore((s) => s.micSensitivity)
  const latencyOffsetMs = useSettingsStore((s) => s.latencyOffsetMs)
  const feedbackSounds = useSettingsStore((s) => s.feedbackSounds)
  const haptics = useSettingsStore((s) => s.haptics)
  const {
    setVolume,
    setMetronomeSound,
    setMicSensitivity,
    setLatencyOffsetMs,
    setFeedbackSounds,
    setHaptics,
  } = useSettingsStore.getState()
  const [calibrating, setCalibrating] = useState(false)
  const install = useInstallState()
  const [installHelp, setInstallHelp] = useState(false)

  const fileInput = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0)
  const [busy, setBusy] = useState(false)

  const doExport = async () => {
    setNotice(null)
    try {
      const result = await saveTextFile(backupFileName(), await exportBackup())
      if (result !== 'cancelled') setNotice({ tone: 'success', message: ro.settings.exported })
    } catch {
      setNotice({ tone: 'error', message: ro.settings.exportFailed })
    }
  }

  const showImportError = (error: BackupError | 'failed') =>
    setNotice({ tone: 'error', message: ro.settings.importErrors[error] })

  const onFilePicked = async (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = ''
    if (!file) return
    setNotice(null)
    const parsed = parseBackup(await file.text())
    if (parsed.ok) setPending(parsed.file)
    else showImportError(parsed.error)
  }

  const confirmImport = async () => {
    if (!pending) return
    setBusy(true)
    try {
      await importBackup(pending)
      await reloadStores()
      setNotice({ tone: 'success', message: ro.settings.imported })
    } catch {
      showImportError('failed')
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  const confirmReset = async () => {
    setBusy(true)
    try {
      await repo.clearProgress()
      await reloadStores()
      setNotice({ tone: 'success', message: ro.settings.resetDone })
    } finally {
      setBusy(false)
      setResetStep(0)
    }
  }

  const summary = pending ? backupSummary(pending) : null

  return (
    <div className="flex flex-col gap-6 pt-2 pb-8">
      <h1 className="text-title">{ro.settings.title}</h1>

      <Section title={ro.settings.sound}>
        <Slider
          label={ro.settings.volume}
          value={Math.round(volume * 100)}
          min={0}
          max={100}
          onChange={(v) => void setVolume(v / 100)}
          valueText={ro.settings.percent(volume)}
          marks={ro.settings.volumeMarks}
        />
        <hr className="border-line" />
        <div className="flex flex-col gap-2">
          <p id="metronome-sound" className="text-body">
            {ro.settings.metronomeSound}
          </p>
          <div role="radiogroup" aria-labelledby="metronome-sound" className="flex gap-2">
            {CLICK_SOUND_IDS.map((sound) => {
              const selected = sound === metronomeSound
              return (
                <button
                  key={sound}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    void setMetronomeSound(sound)
                    void previewClick(sound)
                  }}
                  className={cn(
                    'min-h-button flex-1 rounded-md border-2 border-b-4 px-2 text-body font-extrabold',
                    selected
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface-raised text-ink',
                  )}
                >
                  {ro.settings.metronomeSounds[sound]}
                </button>
              )
            })}
          </div>
        </div>
      </Section>

      <Section title={ro.settings.feedback}>
        <div>
          <Toggle
            label={ro.settings.feedbackSounds}
            checked={feedbackSounds}
            onChange={(on) => void setFeedbackSounds(on)}
          />
          <p className="text-small text-ink-muted">{ro.settings.feedbackSoundsHint}</p>
        </div>
        <hr className="border-line" />
        <div>
          <Toggle
            label={ro.settings.haptics}
            checked={haptics}
            onChange={(on) => void setHaptics(on)}
          />
          <p className="text-small text-ink-muted">{ro.settings.hapticsHint}</p>
        </div>
      </Section>

      <Section title={ro.settings.mic}>
        <Slider
          label={ro.settings.micSensitivity}
          value={Math.round(micSensitivity * 100)}
          min={0}
          max={100}
          step={5}
          onChange={(v) => void setMicSensitivity(v / 100)}
          valueText={micLevelLabel(micSensitivity)}
          marks={ro.settings.micLevels}
        />
        <p className="text-small text-ink-muted">{ro.settings.micHint}</p>
        <hr className="border-line" />
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-body">{ro.calibration.label}</p>
            <p className="text-body font-extrabold" data-testid="latency-value">
              {ro.calibration.value(latencyOffsetMs)}
            </p>
          </div>
          <p className="text-small text-ink-muted">{ro.calibration.hint}</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setCalibrating(true)}>
              {ro.calibration.open}
            </Button>
            {latencyOffsetMs !== 0 && (
              <Button variant="ghost" onClick={() => void setLatencyOffsetMs(0)}>
                {ro.calibration.reset}
              </Button>
            )}
          </div>
        </div>
      </Section>

      <Section title={ro.settings.progress}>
        <p className="text-body text-ink-muted">{ro.settings.progressText}</p>
        {notice && (
          <Toast tone={notice.tone} message={notice.message} onClose={() => setNotice(null)} />
        )}
        <Button variant="secondary" block onClick={() => void doExport()}>
          <DownloadIcon size={20} />
          {ro.settings.export}
        </Button>
        <Button variant="secondary" block onClick={() => fileInput.current?.click()}>
          <UploadIcon size={20} />
          {ro.settings.import}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          data-testid="import-file"
          onChange={(e) => void onFilePicked(e.target.files?.[0])}
        />
        <Button variant="ghost" block className="text-error" onClick={() => setResetStep(1)}>
          <TrashIcon size={20} />
          {ro.settings.reset}
        </Button>
      </Section>

      {!install.standalone && (
        <Section title={ro.install.title}>
          <p className="text-body text-ink-muted">{ro.install.intro}</p>
          <Button variant="secondary" block onClick={() => setInstallHelp(true)}>
            {install.canPrompt ? ro.install.install : ro.install.showHow}
          </Button>
          <InstallHelp open={installHelp} onClose={() => setInstallHelp(false)} state={install} />
        </Section>
      )}

      <Section title={ro.settings.about}>
        <div>
          <p className="text-subheading">{ro.app.name}</p>
          <p className="text-body text-ink-muted">{ro.settings.version(__APP_VERSION__)}</p>
        </div>
        <Link
          to="/despre"
          className="flex min-h-tap items-center justify-between rounded-md text-body font-extrabold text-primary"
        >
          {ro.privacy.open}
          <ChevronRightIcon size={20} />
        </Link>
      </Section>

      <Modal open={calibrating} onClose={() => setCalibrating(false)} title={ro.calibration.title}>
        {calibrating && (
          <LatencyCalibration
            onSave={(ms) => {
              void setLatencyOffsetMs(ms)
              setCalibrating(false)
            }}
          />
        )}
      </Modal>

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title={ro.settings.importConfirmTitle}
      >
        {summary && (
          <p className="text-body text-ink-muted">
            {ro.settings.importConfirmText(summary.lessons, summary.xp, summary.badges)}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-3">
          <Button block disabled={busy} onClick={() => void confirmImport()}>
            {ro.settings.importConfirm}
          </Button>
          <Button variant="secondary" block onClick={() => setPending(null)}>
            {ro.settings.cancel}
          </Button>
        </div>
      </Modal>

      <Modal
        open={resetStep === 1}
        onClose={() => setResetStep(0)}
        title={ro.settings.resetTitle}
        hideClose
      >
        <p className="text-body text-ink-muted">{ro.settings.resetText}</p>
        <div className="mt-5 flex flex-col gap-3">
          <Button variant="danger" block onClick={() => setResetStep(2)}>
            {ro.settings.resetConfirm}
          </Button>
          <Button variant="secondary" block onClick={() => setResetStep(0)}>
            {ro.settings.cancel}
          </Button>
        </div>
      </Modal>

      <Modal
        open={resetStep === 2}
        onClose={() => setResetStep(0)}
        title={ro.settings.resetFinalTitle}
        hideClose
      >
        <p className="text-body text-ink-muted">{ro.settings.resetFinalText}</p>
        <div className="mt-5 flex flex-col gap-3">
          <Button variant="danger" block disabled={busy} onClick={() => void confirmReset()}>
            {ro.settings.resetFinalConfirm}
          </Button>
          <Button variant="secondary" block onClick={() => setResetStep(0)}>
            {ro.settings.cancel}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
