import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, type Pitch } from '@/core/pitch'
import type { MusicEvent } from '@/core/rhythm'
import { ro, type InstrumentId } from '@/i18n/ro'
import { explainStepSchema, type StepOf } from '../schema'
import { ExplainStep } from './ExplainStep'

/** A fake sequence player: the test fires events and ends playback by hand. */
const audio = vi.hoisted(() => ({
  playNote: vi.fn(),
  playChord: vi.fn(),
  sequences: [] as {
    events: MusicEvent[]
    bpm: number
    onEvent?: (i: number) => void
    stop: ReturnType<typeof vi.fn>
    end: () => void
  }[],
}))

vi.mock('@/audio/engine', () => ({
  playNote: (...args: unknown[]) => {
    audio.playNote(...args)
    return Promise.resolve()
  },
  playChord: (...args: unknown[]) => {
    audio.playChord(...args)
    return Promise.resolve()
  },
  playSequence: (
    events: MusicEvent[],
    bpm: number,
    options: { onEvent?: (i: number) => void } = {},
  ) => {
    let end = () => {}
    const finished = new Promise<void>((resolve) => (end = resolve))
    const stop = vi.fn(() => end())
    audio.sequences.push({ events, bpm, onEvent: options.onEvent, stop, end })
    return { stop, finished }
  },
}))

// The engraved staff is tested on its own (E4-03); here we check what it is given.
vi.mock('@/components/notation/Staff', () => ({
  Staff: ({
    events,
    highlightIndex,
    showNoteLabels,
    chordSymbols,
    strumArrows,
  }: {
    events: { pitches?: Pitch[] }[]
    highlightIndex?: number
    showNoteLabels?: boolean
    chordSymbols?: (string | null)[]
    strumArrows?: (string | null)[]
  }) => (
    <div
      data-testid="staff"
      data-notes={events.map((e) => (e.pitches ?? []).map(format).join('+')).join(' ')}
      data-highlight={highlightIndex ?? ''}
      data-labels={String(Boolean(showNoteLabels))}
      data-chords={(chordSymbols ?? []).map((c) => c ?? '-').join(' ')}
      data-arrows={(strumArrows ?? []).map((a) => a ?? '-').join(' ')}
    />
  ),
}))

const noop = () => {}

function renderStep(input: unknown, instrument: InstrumentId = 'mandolin') {
  const step = explainStepSchema.parse(input) as StepOf<'explain'>
  return render(
    <ExplainStep
      step={step}
      instrument={instrument}
      outcome={undefined}
      onPending={noop}
      onComplete={noop}
    />,
  )
}

const M11 = {
  type: 'explain',
  titleRo: 'Patru note pe coarda La',
  textRo: 'Apeși căsuța 2 pentru **Si** și Fa{#} nu.',
  visual: { kind: 'fretboard', markers: [], showStaff: true },
  animate: { positions: [0, 2, 3, 5].map((fret) => ({ string: 2, fret })), bpm: 60 },
}

const markers = () =>
  [...document.querySelectorAll('[data-marker]')].map(
    (m) => `${m.getAttribute('data-fret')}:${m.getAttribute('data-state')}`,
  )

beforeEach(() => {
  audio.playNote.mockClear()
  audio.playChord.mockClear()
  audio.sequences.length = 0
})

describe('explanation step', () => {
  it('renders bold text and inline note symbols', () => {
    renderStep(M11)
    expect(screen.getByText('Si', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByText('♯')).toBeInTheDocument()
    expect(screen.queryByText(/\{#\}/)).not.toBeInTheDocument()
  })

  it('M11: animates La-Si-Do-Re on the La string, with sound, staff in step', async () => {
    const user = userEvent.setup()
    renderStep(M11)
    expect(markers()).toEqual(['0:neutral', '2:neutral', '3:neutral', '5:neutral'])
    expect(screen.getByTestId('staff')).toHaveAttribute('data-notes', 'A4 B4 C5 D5')

    await user.click(screen.getByRole('button', { name: ro.explain.listenNotes }))
    const [sequence] = audio.sequences
    expect(sequence?.bpm).toBe(60)
    expect(sequence?.events.map((e) => (e.kind === 'note' ? format(e.pitches[0]!) : 'r'))).toEqual([
      'A4',
      'B4',
      'C5',
      'D5',
    ])

    act(() => sequence?.onEvent?.(0))
    expect(markers()).toEqual(['0:target', '2:neutral', '3:neutral', '5:neutral'])
    expect(screen.getByTestId('staff')).toHaveAttribute('data-highlight', '0')
    act(() => sequence?.onEvent?.(2))
    expect(markers()).toEqual(['0:neutral', '2:neutral', '3:target', '5:neutral'])
    expect(screen.getByTestId('staff')).toHaveAttribute('data-highlight', '2')
    expect(screen.getByRole('button', { name: ro.explain.stop })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await act(async () => sequence?.end())
    expect(markers()).toEqual(['0:neutral', '2:neutral', '3:neutral', '5:neutral'])
    expect(screen.getByRole('button', { name: ro.explain.listenNotes })).toBeInTheDocument()
  })

  it('stops the animation on "Oprește" and when the step goes away', async () => {
    const user = userEvent.setup()
    const { unmount } = renderStep(M11)
    await user.click(screen.getByRole('button', { name: ro.explain.listenNotes }))
    await user.click(screen.getByRole('button', { name: ro.explain.stop }))
    expect(audio.sequences[0]?.stop).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: ro.explain.listenNotes })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: ro.explain.listenNotes }))
    unmount()
    expect(audio.sequences[1]?.stop).toHaveBeenCalled()
  })

  it('draws its own board for an animation without a fretboard visual', () => {
    renderStep({
      type: 'explain',
      textRo: 'x',
      animate: { positions: [{ string: 3, fret: 1 }] },
    })
    expect(screen.getByTestId('explain-board')).toBeInTheDocument()
    expect(markers()).toEqual(['1:neutral'])
    expect(screen.queryByTestId('staff')).not.toBeInTheDocument()
  })

  it('shows fretboard markers with labels and fingers', () => {
    renderStep({
      type: 'explain',
      textRo: 'x',
      visual: {
        kind: 'fretboard',
        markers: [{ string: 0, fret: 2, finger: 1, label: 'La' }],
        fretRange: [0, 4],
      },
    })
    expect(markers()).toEqual(['2:neutral'])
    expect(document.querySelector('[data-marker] text')).toHaveTextContent('La')
  })

  it('plays a note, a chord and a sequence with "Ascultă"', async () => {
    const user = userEvent.setup()
    const { unmount } = renderStep({
      type: 'explain',
      textRo: 'x',
      listen: { kind: 'note', note: 'A4' },
    })
    await user.click(screen.getByRole('button', { name: ro.explain.listenNote }))
    expect(format(audio.playNote.mock.calls[0]![0] as Pitch)).toBe('A4')
    unmount()

    const chord = renderStep(
      { type: 'explain', textRo: 'x', listen: { kind: 'chord', chord: 'G', strum: 'up' } },
      'guitar',
    )
    await user.click(screen.getByRole('button', { name: ro.explain.listenChord }))
    const [pitches, options] = audio.playChord.mock.calls[0] as [Pitch[], { strum: string }]
    expect(pitches.map(format)).toEqual(['G2', 'B2', 'D3', 'G3', 'B3', 'G4'])
    expect(options.strum).toBe('up')
    chord.unmount()

    renderStep({
      type: 'explain',
      textRo: 'x',
      listen: { kind: 'sequence', events: 'G4 A4', bpm: 90 },
    })
    await user.click(screen.getByRole('button', { name: ro.explain.listen }))
    expect(audio.sequences[0]?.bpm).toBe(90)
    expect(screen.getByRole('button', { name: ro.explain.stop })).toBeInTheDocument()
  })

  it('shows a guitar chord diagram, and the chord name where there is none', () => {
    const guitar = renderStep(
      { type: 'explain', textRo: 'x', visual: { kind: 'chordDiagram', chord: 'Am' } },
      'guitar',
    )
    expect(screen.getByRole('img', { name: /Am/ })).toBeInTheDocument()
    guitar.unmount()

    renderStep({ type: 'explain', textRo: 'x', visual: { kind: 'chordDiagram', chord: 'Am' } })
    expect(screen.getByTestId('chord-name')).toHaveTextContent('Am')
    expect(screen.getByTestId('chord-name')).toHaveTextContent('La minor')
  })

  it('E9: a staff snippet can show chord symbols and strum arrows (explicit ones win over picking)', () => {
    renderStep(
      {
        type: 'explain',
        textRo: 'x',
        visual: {
          kind: 'staff',
          events: 'E3:q E3:q E3:q E3:q',
          timeSig: '4/4',
          chords: ['Em', null, null, null],
          arrows: ['down', 'down', 'up', null],
          picking: true,
        },
      },
      'guitar',
    )
    expect(screen.getByTestId('staff')).toHaveAttribute('data-chords', 'Em - - -')
    expect(screen.getByTestId('staff')).toHaveAttribute('data-arrows', 'down down up -')
  })

  it('shows a staff snippet and an image', () => {
    const staff = renderStep({
      type: 'explain',
      textRo: 'x',
      visual: { kind: 'staff', events: 'C5:h D5:h', showNoteLabels: true },
    })
    expect(screen.getByTestId('staff')).toHaveAttribute('data-notes', 'C5 D5')
    expect(screen.getByTestId('staff')).toHaveAttribute('data-labels', 'true')
    staff.unmount()

    renderStep({
      type: 'explain',
      textRo: 'x',
      visual: { kind: 'image', src: '/images/mandolina.svg', altRo: 'O mandolină' },
    })
    expect(screen.getByRole('img', { name: 'O mandolină' })).toHaveAttribute(
      'src',
      '/images/mandolina.svg',
    )
  })

  it('has no buttons when there is nothing to hear', () => {
    renderStep({ type: 'explain', textRo: 'Doar text.' })
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
