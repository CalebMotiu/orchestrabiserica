/**
 * Development-only gallery of the base UI components (route /dev/ui).
 * Excluded from production builds and from the no-hardcoded-strings check;
 * section labels are developer-facing English.
 */
import { useState, type ReactNode } from 'react'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StreakChip, XpChip } from '@/components/ui/Chips'
import { Mascot, MASCOT_MOODS } from '@/components/ui/Mascot'
import { BottomSheet, Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Slider } from '@/components/ui/Slider'
import { StarRating } from '@/components/ui/StarRating'
import { Toast } from '@/components/ui/Toast'
import { Toggle } from '@/components/ui/Toggle'
import { tokens } from '@/design/tokens'
import { ro } from '@/i18n/ro'

// Literal class names so Tailwind generates them.
const TEXT_CLASS = {
  display: 'text-display',
  title: 'text-title',
  heading: 'text-heading',
  subheading: 'text-subheading',
  'body-lg': 'text-body-lg',
  body: 'text-body',
  small: 'text-small',
  caption: 'text-caption uppercase',
  button: 'text-button',
  number: 'text-number',
} as const

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-4">
      <h2 className="text-caption text-ink-muted uppercase">{title}</h2>
      {children}
    </Card>
  )
}

export function Component() {
  const [modal, setModal] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [sound, setSound] = useState(true)
  const [metronome, setMetronome] = useState(false)
  const [bpm, setBpm] = useState(80)
  const [stars, setStars] = useState(3)
  const [replay, setReplay] = useState(0)

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4 pb-12">
      <header className="flex items-center gap-4">
        <Mascot mood="happy" size={72} />
        <div>
          <h1 className="text-title">{ro.app.name}</h1>
          <p className="text-small text-ink-muted">/dev/ui — design system v1</p>
        </div>
      </header>

      <Section title="Colours">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {Object.entries(tokens.color).map(([name, hex]) => (
            <div key={name} className="text-small">
              <div className="h-10 rounded-sm border-2 border-line" style={{ background: hex }} />
              <p className="font-extrabold">{name}</p>
              <p className="text-ink-muted">{hex}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        {Object.entries(TEXT_CLASS).map(([style, cls]) => (
          <p key={style} className={cls}>
            {style} — Bravo! Ai terminat lecția. ă â î ș ț
          </p>
        ))}
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>{ro.common.start}</Button>
          <Button variant="secondary">{ro.common.back}</Button>
          <Button variant="ghost">{ro.common.gotIt}</Button>
          <Button disabled>{ro.common.check}</Button>
          <Button variant="success">{ro.common.continue}</Button>
          <Button variant="danger">{ro.common.retry}</Button>
        </div>
      </Section>

      <Section title="Rewards">
        <div className="flex flex-wrap items-end gap-6">
          <StarRating key={replay} value={stars} size="lg" animated />
          <StarRating value={2} />
          <StarRating value={1} size="sm" />
          <StarRating value={0} size="sm" />
        </div>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((n) => (
            <Button
              key={n}
              variant="secondary"
              onClick={() => (setStars(n), setReplay((r) => r + 1))}
            >
              {n}★
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <XpChip xp={15} gained />
          <XpChip xp={1240} />
          <StreakChip days={7} />
          <StreakChip days={21} />
          <StreakChip days={1} />
          <StreakChip days={0} />
        </div>
      </Section>

      <Section title="Progress">
        <ProgressBar value={0.65} tone="success" />
        <ProgressBar value={0.85} tone="mandolin" />
        <ProgressBar value={0.3} tone="guitar" />
        <ProgressBar value={0.15} tone="piano" />
        <ProgressBar value={0} />
      </Section>

      <Section title="Toggle, slider, toast">
        <Toggle label="Sunete" checked={sound} onChange={setSound} />
        <Toggle label="Metronom" checked={metronome} onChange={setMetronome} />
        <Slider
          label="Tempo"
          value={bpm}
          min={40}
          max={160}
          onChange={setBpm}
          valueText={`${bpm} BPM`}
          marks={['Încet', 'Normal', 'Repede']}
        />
        <Toast tone="success" message="Corect! +10 XP" />
        <Toast tone="error" message="Nu te aud. Apropie telefonul de mandolină." />
        <Toast
          tone="info"
          message={ro.pwa.updateAvailable}
          action={{ label: ro.pwa.reload, onClick: () => {} }}
          onClose={() => {}}
        />
      </Section>

      <Section title="Modal and bottom sheet">
        <div className="flex gap-3">
          <Button onClick={() => setModal(true)}>Modal</Button>
          <Button variant="secondary" onClick={() => setSheet(true)}>
            Bottom sheet
          </Button>
        </div>
        <Modal open={modal} onClose={() => setModal(false)} title="Bravo! Ai terminat lecția.">
          <div className="flex flex-col items-center gap-4 text-center">
            <Mascot mood="celebrating" size={120} />
            <StarRating value={3} animated />
            <p className="text-ink-muted">Ai câștigat +20 XP.</p>
            <Button block onClick={() => setModal(false)}>
              {ro.common.continue}
            </Button>
          </div>
        </Modal>
        <BottomSheet open={sheet} onClose={() => setSheet(false)} title="Primele note pe coarda La">
          <p className="mb-4 text-ink-muted">Si, Do# și Re pe coarda La.</p>
          <Button block onClick={() => setSheet(false)}>
            {ro.common.start}
          </Button>
        </BottomSheet>
      </Section>

      <Section title="Continuă bar">
        <BottomCta fixed={false}>
          <Button block size="lg">
            {ro.common.continue}
          </Button>
        </BottomCta>
        <BottomCta
          fixed={false}
          tone="success"
          title="Bravo! Corect."
          message="Ai cântat nota La perfect."
        >
          <Button block size="lg" variant="success">
            {ro.common.continue}
          </Button>
        </BottomCta>
        <BottomCta fixed={false} tone="error" title="Aproape!" message="Răspunsul corect: Re">
          <Button block size="lg" variant="danger">
            {ro.common.gotIt}
          </Button>
        </BottomCta>
      </Section>

      <Section title="Mascot — Figaro">
        <div className="flex flex-wrap gap-6">
          {MASCOT_MOODS.map((mood) => (
            <figure key={mood} className="flex flex-col items-center gap-1">
              <Mascot mood={mood} size={96} />
              <figcaption className="text-caption text-ink-muted uppercase">{mood}</figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </main>
  )
}
