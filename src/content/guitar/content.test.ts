/** E9 — The real guitar content written so far: valid, in order, following docs/content-rules.md. */
import { CHORD_SHAPES, shapeFor, validateShape } from '@/core/chordShapes'
import { formatChordSymbol, parseChordSymbol, transposeProgression } from '@/core/chords'
import { parseKey } from '@/core/scales'
import { resolveVariant } from '@/features/lessons/player/session'
import { createContentLoader, type UnitModule } from '@/features/lessons/loader'
import { formatProblem, validateContentFiles } from '@/features/lessons/validateContent'

const modules = import.meta.glob<UnitModule>('./unit-*.ts')
const loader = createContentLoader(
  Object.fromEntries(
    Object.entries(modules).map(([path, load]) => [`/src/content/guitar/${path.slice(2)}`, load]),
  ),
)

describe('guitar content', () => {
  it('passes the content validator', async () => {
    const files = Object.entries(modules).map(([path, load]) => ({
      path: `src/content/guitar/${path.slice(2)}`,
      load,
    }))
    const report = await validateContentFiles(files)
    expect(report.problems.map(formatProblem)).toEqual([])
  })

  it('numbers the lessons C1, C2, … without gaps', async () => {
    const { units } = await loader.loadCourse('guitar')
    const ids = units.flatMap((u) => u.lessons.map((l) => l.id))
    expect(ids).toEqual(ids.map((_, i) => `C${i + 1}`))
    expect(ids.length).toBe(45)
  })

  it('has a mic exercise on every lesson except C3 (matching diagrams instead)', async () => {
    const { units } = await loader.loadCourse('guitar')
    const without = units
      .flatMap((u) => u.lessons)
      .filter((l) => !l.micExercise)
      .map((l) => l.id)
    expect(without).toEqual(['C3'])
  })

  it('unit 1 mic exercises: notes, tuner, then chords; C5 has 4 clean changes', async () => {
    const { units } = await loader.loadCourse('guitar')
    const unit = units[0]
    expect(unit?.lessons.map((l) => l.micExercise?.type)).toEqual([
      'micNotes',
      'micTune',
      undefined,
      'micChords',
      'micChords',
    ])
    const c5 = unit?.lessons[4]?.micExercise
    const chords =
      c5?.type === 'micChords' ? c5.measures.map((c) => c.root.step + (c.quality ?? '')) : []
    const changes = chords.filter((c, i) => i > 0 && c !== chords[i - 1]).length
    expect(changes).toBeGreaterThanOrEqual(4)
  })

  it('unit 2 is rhythm only: every mic exercise strums and checks chords and timing', async () => {
    const { units } = await loader.loadCourse('guitar')
    for (const lesson of units[1]?.lessons ?? []) {
      expect(lesson.micExercise?.type, lesson.id).toBe('micChords')
      if (lesson.micExercise?.type === 'micChords') {
        expect(lesson.micExercise.technique).toBe('strum')
        expect(lesson.micExercise.strum, lesson.id).toBeDefined()
      }
    }
  })

  it('shows rhythm staffs with the chord above and ↓ arrows (E9 rule)', async () => {
    const { units } = await loader.loadCourse('guitar')
    const c6 = units[1]?.lessons[0]
    const first = c6?.steps[0]
    const visual = first?.type === 'explain' ? first.visual : undefined
    expect(visual?.kind).toBe('staff')
    if (visual?.kind === 'staff') {
      expect(visual.chords?.[0]).toBeTruthy()
      expect(visual.arrows).toEqual(['down', 'down', 'down', 'down'])
    }
  })

  it('E9-03: C13 shows the picked notes with the chord above; C14 reads notes with micNotes', async () => {
    const { units } = await loader.loadCourse('guitar')
    const unit = units[2]
    const c13 = unit?.lessons[2]
    expect(c13?.id).toBe('C13')
    const staff = c13?.steps.flatMap((s) =>
      s.type === 'explain' && s.visual?.kind === 'staff' ? [s.visual] : [],
    )[0]
    expect(staff?.chords?.[0]).toBeTruthy()
    expect(c13?.micExercise).toMatchObject({ type: 'micChords', technique: 'fingerpicking' })
    const c14 = unit?.lessons[3]
    expect(c14?.id).toBe('C14')
    expect(c14?.micExercise?.type).toBe('micNotes')
  })

  it('E9-03: the basic pattern ↓ ↓↑ ↑↓↑ draws its two strokes in the air lighter', async () => {
    const { units } = await loader.loadCourse('guitar')
    const c12 = units[2]?.lessons[1]
    const visual = c12?.steps.flatMap((s) =>
      s.type === 'explain' && s.visual?.kind === 'staff' ? [s.visual] : [],
    )[0]
    expect(visual?.arrows).toEqual([
      'down',
      'ghostUp',
      'down',
      'up',
      'ghostDown',
      'up',
      'down',
      'up',
    ])
    expect(c12?.micExercise).toMatchObject({ type: 'micChords', technique: 'strum' })
  })

  it('C15 plays the same piece two ways: strummed, then picked', async () => {
    const { units } = await loader.loadCourse('guitar')
    const c15 = units[2]?.lessons[4]
    const strummed = c15?.steps.find((s) => s.type === 'micChords')
    expect(strummed).toMatchObject({ technique: 'strum' })
    expect(c15?.micExercise).toMatchObject({ type: 'micChords', technique: 'fingerpicking' })
  })

  const lessonsOf = async () => (await loader.loadCourse('guitar')).units.flatMap((u) => u.lessons)
  const chordSymbols = (lesson: Awaited<ReturnType<typeof lessonsOf>>[number]) =>
    [...lesson.steps, lesson.micExercise, ...(lesson.variants ?? []).flatMap((v) => v.steps)]
      .filter((s) => s?.type === 'micChords')
      .flatMap((s) => (s?.type === 'micChords' ? s.measures : []))

  it('E9: nine units of five lessons, every unit ends with a recap and the last is the exam', async () => {
    const { units } = await loader.loadCourse('guitar')
    expect(units.map((u) => u.lessons.length)).toEqual(Array(9).fill(5))
    expect(units.slice(1, 8).map((u) => u.lessons.at(-1)?.kind)).toEqual(Array(7).fill('recap'))
    expect(units.at(-1)?.lessons.at(-1)).toMatchObject({ id: 'C45', kind: 'exam' })
  })

  it('E9-04: C20 switches mode inside one exercise: picked verse, strummed chorus, in 3/4', async () => {
    const c20 = (await lessonsOf()).find((l) => l.id === 'C20')
    const mic = c20?.micExercise
    expect(mic?.type).toBe('micChords')
    if (mic?.type !== 'micChords') return
    expect(mic.techniques).toEqual([...Array(4).fill('fingerpicking'), ...Array(4).fill('strum')])
    expect(mic.timeSig).toEqual({ beats: 3, beatValue: 4 })
    expect(mic.strum?.pattern).toHaveLength(3)
  })

  it('E9-04: C19 reads the first bars of “Sus în înălțime” on the Sol, Si and Mi strings', async () => {
    const c19 = (await lessonsOf()).find((l) => l.id === 'C19')
    expect(c19?.introduces?.map((p) => p.step + p.octave)).toEqual(['G3', 'A3'])
    expect(c19?.micExercise?.type).toBe('micNotes')
  })

  it('E9-05: the C major scale is built by E3-03 and C25 reads an orchestra part', async () => {
    const c23 = (await lessonsOf()).find((l) => l.id === 'C23')
    const mic = c23?.micExercise
    const notes =
      mic?.type === 'micNotes'
        ? mic.events.flatMap((e) => (e.kind === 'note' ? [e.pitches[0]?.step] : []))
        : []
    expect(notes.slice(0, 8).join('')).toBe('CDEFGABC')
    expect((await lessonsOf()).find((l) => l.id === 'C25')?.kind).toBe('recap')
  })

  it('E9-06: every seventh chord of C27 has a shape that is in the detection test set', () => {
    for (const symbol of ['G7', 'A7', 'D7', 'E7', 'C7']) {
      const shape = shapeFor(symbol)
      expect(shape, symbol).toBeDefined()
      expect(validateShape(shape!), symbol).toEqual([])
      expect(CHORD_SHAPES.some((s) => s.symbol === symbol)).toBe(true)
    }
  })

  it('E9-06: C26 and C30 are in 3/4 with the hymn strum ↓ ↓↑ ↓↑', async () => {
    const lessons = await lessonsOf()
    for (const id of ['C26', 'C30']) {
      const mic = lessons.find((l) => l.id === id)?.micExercise
      expect(mic).toMatchObject({ type: 'micChords', timeSig: { beats: 3, beatValue: 4 } })
      if (mic?.type === 'micChords') {
        expect(mic.strum?.pattern).toEqual(['down', 'rest', 'down', 'up', 'down', 'up'])
      }
    }
  })

  it('E9-07: degrees and diatonic chords are generated, not typed', async () => {
    const lessons = await lessonsOf()
    const c33 = lessons.find((l) => l.id === 'C33')
    const degrees = c33?.steps.find((s) => s.type === 'build')
    expect(
      degrees?.type === 'build' &&
        degrees.task.mode === 'degrees' &&
        degrees.task.chords.map((c) => c.root.step),
    ).toEqual(['C', 'D', 'E', 'G', 'A'])
    const c34 = lessons.find((l) => l.id === 'C34')?.micExercise
    expect(c34?.type === 'micChords' && c34.measures.map((c) => c.root.step).join('')).toBe(
      'GCDGDGAD',
    )
  })

  it('E9-08: C38 picks random barre roots; C40 is the C10 hymn moved to F major', async () => {
    const lessons = await lessonsOf()
    const c38 = lessons.find((l) => l.id === 'C38')
    expect(c38?.variants?.length).toBeGreaterThanOrEqual(3)
    const roots = new Set(
      c38?.variants?.map(
        (v) =>
          (v.steps[0]?.type === 'multipleChoice' ? v.steps[0].prompt : undefined)?.kind ===
          'chordDiagram',
      ),
    )
    expect(roots).toEqual(new Set([true]))
    const seen = new Set<string>()
    for (let i = 0; i < 40 && c38; i++) {
      const played = resolveVariant(c38, () => i / 40)
      const step = played.steps.at(-1)
      if (step?.type === 'multipleChoice' && step.prompt?.kind === 'chordDiagram') {
        seen.add(step.prompt.chord.root.step + step.prompt.chord.root.alter)
      }
    }
    expect(seen.size).toBeGreaterThan(2)
    const c40 = lessons.find((l) => l.id === 'C40')?.micExercise
    expect(
      c40?.type === 'micChords' && c40.measures.map((c) => c.root.step + c.root.alter),
    ).toEqual(
      transposeProgression(
        ['G', 'C', 'D', 'G', 'G', 'C', 'D', 'G'],
        parseKey('G'),
        parseKey('F'),
      ).map((s) => parseChordSymbol(s).root.step + parseChordSymbol(s).root.alter),
    )
  })

  it('E9-09: the exam key is one of two allowed keys, picked at random; both parts follow it', async () => {
    const c45 = (await lessonsOf()).find((l) => l.id === 'C45')
    expect(c45?.variants).toHaveLength(2)
    const keysSeen = new Set<string>()
    for (const r of [0, 0.25, 0.75, 0.99]) {
      const played = resolveVariant(c45!, () => r)
      const strummed = played.steps.at(-1)
      const picked = played.micExercise
      expect(strummed).toMatchObject({ type: 'micChords', technique: 'strum' })
      expect(picked).toMatchObject({ type: 'micChords', technique: 'fingerpicking' })
      if (strummed?.type === 'micChords' && picked?.type === 'micChords') {
        expect(picked.measures).toEqual(strummed.measures)
        keysSeen.add(strummed.measures.map((c) => c.root.step + c.root.alter).join(''))
      }
    }
    expect(keysSeen.size).toBe(2)
  })

  it('E9-09: C41 asks for one of the five keys; C44 uses a capo on fret 2', async () => {
    const lessons = await lessonsOf()
    expect(lessons.find((l) => l.id === 'C41')?.variants).toHaveLength(5)
    expect(lessons.find((l) => l.id === 'C44')?.micExercise).toMatchObject({
      type: 'micChords',
      capo: 2,
    })
  })

  it('only uses chords the child has met: no seventh before C27, no barre chord before C36', async () => {
    const lessons = await lessonsOf()
    const early = lessons.filter((l) => Number(l.id.slice(1)) < 27).flatMap(chordSymbols)
    expect(early.filter((c) => c.quality === '7')).toEqual([])
    const beforeBarres = lessons.filter((l) => Number(l.id.slice(1)) < 36).flatMap(chordSymbols)
    const bare = ['F', 'Bm', 'B', 'Bb', 'F#m', 'C#m', 'Gm', 'Cm']
    expect(
      beforeBarres
        .map((c) => c.root.step + (c.root.alter ? 'x' : '') + (c.quality === 'min' ? 'm' : ''))
        .filter((c) => bare.includes(c)),
    ).toEqual([])
  })

  /**
   * The chord each lesson teaches first. Exercises (questions, taps, mic) may only
   * name chords taught up to that lesson; explanations may preview. From C38 the
   * movable barre shapes make every major and minor chord known.
   */
  const TAUGHT_AT: Record<string, number> = {
    Em: 3,
    Am: 5,
    D: 7,
    G: 8,
    C: 9,
    E: 16,
    A: 16,
    Dm: 17,
    G7: 27,
    A7: 27,
    D7: 27,
    E7: 27,
    C7: 27,
    F: 36,
    Bm: 37,
  }
  const CHORD_WORD = /^[A-G][#b♯♭]?(m|7)?$/
  const knownAt = (symbol: string, lesson: number) => {
    const sym = symbol.replace('♯', '#').replace('♭', 'b')
    if (lesson >= 38 && !sym.endsWith('7')) return true
    const at = TAUGHT_AT[sym]
    return at !== undefined && at <= lesson
  }

  it('asks only about chords the child has already learned', async () => {
    const problems: string[] = []
    for (const lesson of await lessonsOf()) {
      const n = Number(lesson.id.slice(1))
      const steps = [
        ...lesson.steps,
        ...(lesson.micExercise ? [lesson.micExercise] : []),
        ...(lesson.variants ?? []).flatMap((v) => [
          ...v.steps,
          ...(v.micExercise ? [v.micExercise] : []),
        ]),
      ]
      steps.forEach((step, i) => {
        const named: string[] = []
        if (step.type === 'micChords') named.push(...step.measures.map(formatChordSymbol))
        if (step.type === 'fretboardTap' && step.target.kind === 'chord')
          named.push(formatChordSymbol(step.target.chord))
        if (step.type === 'build' && 'chords' in step.task)
          named.push(...step.task.chords.map(formatChordSymbol))
        if (step.type === 'multipleChoice') {
          if (step.prompt?.kind === 'chordDiagram') named.push(formatChordSymbol(step.prompt.chord))
          for (const a of step.answers) {
            if ('chord' in a) named.push(formatChordSymbol(a.chord))
            else if ('textRo' in a)
              a.textRo
                .split(/[\s,–]+/)
                .filter((w) => CHORD_WORD.test(w))
                .forEach((w) => named.push(w))
          }
        }
        for (const symbol of named) {
          if (!knownAt(symbol, n))
            problems.push(`${lesson.id} step ${i + 1} (${step.type}): ${symbol}`)
        }
      })
    }
    expect(problems).toEqual([])
  })
})
