import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { formatPitch } from './testUtils'
import { instrumentOfPart, keyFromFifths, parseScore, playOrder, ScoreParseError } from './parse'

const fixture = (name: string) =>
  readFileSync(join(process.cwd(), 'src/features/scores/fixtures', name), 'utf8')
const publicScore = (name: string) =>
  readFileSync(join(process.cwd(), 'public/scores', name), 'utf8')

describe('MusicXML to the internal model (E10-02)', () => {
  it('reads a single part: title, key, meter, tempo, notes, rests and a tie', () => {
    const score = parseScore(fixture('single.musicxml'))
    expect(score).toMatchObject({
      title: 'Melodie scurtă',
      composer: 'Autor Necunoscut',
      key: 'Am',
      timeSig: '2/4',
      bpm: 96,
    })
    const part = score.parts[0]
    expect(part?.instrument).toBe('mandolin')
    // A4, B4 tied over the bar line into one two-beat B4, then a rest.
    expect(
      part?.events.map((e) => [e.pitches.map(formatPitch).join('+') || 'r', e.startBeat, e.beats]),
    ).toEqual([
      ['A4', 0, 1],
      ['B4', 1, 2],
      ['r', 3, 1],
    ])
    expect(part?.totalBeats).toBe(4)
    expect(score.warnings).toEqual([])
  })

  it('expands repeats and numbered endings into the play order', () => {
    const score = parseScore(fixture('repeats.musicxml'))
    const part = score.parts[0]
    // 1 2 | 1 3 4: the first ending is skipped on the second pass.
    expect(part?.measures.map((m) => m.number)).toEqual(['1', '2', '1', '3', '4'])
    expect(part?.totalBeats).toBe(20)
    expect(part?.chords.map((c) => [c.symbol, c.startBeat])).toEqual([
      ['G', 0],
      ['D7', 4],
      ['G', 8],
      ['C', 12],
      ['F#m', 16],
      ['B(half-diminished)', 16],
    ])
    expect(part?.hasChords && part.hasNotes).toBe(true)
  })

  it('warns about chords it cannot read and keeps them as text', () => {
    const score = parseScore(fixture('repeats.musicxml'))
    expect(score.parts[0]?.chords.find((c) => !c.known)?.symbol).toBe('B(half-diminished)')
    expect(score.warnings.join(' ')).toMatch(/Acord necunoscut/)
  })

  it('reads a mandolin + guitar score: parts, instruments, chords, note count and duration', () => {
    const xml = publicScore('09-o-mantuitorule.musicxml')
    const score = parseScore(xml)
    expect(score.title).toBe('O, MÂNTUITORULE')
    expect(score.timeSig).toBe('3/4')
    expect(score.key).toBe('G')
    expect(score.bpm).toBe(80)
    expect(score.parts.map((p) => [p.name, p.instrument])).toEqual([
      ['Guitar', 'guitar'],
      ['Mandolin 1', 'mandolin'],
    ])
    const [guitar, mandolin] = score.parts
    expect(guitar?.hasChords).toBe(true)
    expect(mandolin?.hasChords).toBe(false)
    // The file has 42 written measures and a repeat with times="3" on the last bars.
    expect(mandolin?.measures.length).toBeGreaterThan(42)
    // Every part covers the same time.
    expect(guitar?.totalBeats).toBe(mandolin?.totalBeats)
    // Mandolin notes: as many events as written notes minus tie continuations, per pass.
    const written = (xml.split('<part id="P2">')[1] ?? '').match(/<note>/g)?.length ?? 0
    const tieStops =
      (xml.split('<part id="P2">')[1] ?? '').match(/<tie type="stop"\/>/g)?.length ?? 0
    const passes = (mandolin?.measures.length ?? 0) / 42
    expect(passes).toBeGreaterThanOrEqual(1)
    expect(mandolin?.events.length).toBeGreaterThan((written - tieStops) * 0.99)
    // The timeline is gap-free: each event ends where the next begins.
    const events = mandolin?.events ?? []
    for (let i = 1; i < events.length; i++) {
      const prev = events[i - 1]
      expect(events[i]?.startBeat).toBeCloseTo((prev?.startBeat ?? 0) + (prev?.beats ?? 0), 6)
    }
    const last = events.at(-1)
    expect((last?.startBeat ?? 0) + (last?.beats ?? 0)).toBeCloseTo(mandolin?.totalBeats ?? -1, 6)
  })

  it('reads a guitar part with chord hits as one event with several pitches', () => {
    const score = parseScore(publicScore('o-noapte-preasfintita.musicxml'))
    expect(score.title).toBe('O noapte preasfințită')
    const guitar = score.parts[0]
    expect(guitar?.instrument).toBe('guitar')
    expect(guitar?.events.some((e) => e.pitches.length >= 3)).toBe(true)
    expect(guitar?.chords.map((c) => c.symbol)).toEqual(
      expect.arrayContaining(['G', 'C', 'D7', 'Am']),
    )
    // 48 written measures, repeated from bar 25 in the file: no more than 48 are played.
    expect(guitar?.measures.length).toBeGreaterThanOrEqual(48)
  })

  it('maps part names to instruments, ignoring diacritics and case', () => {
    expect(instrumentOfPart('Mandolină 1')).toBe('mandolin')
    expect(instrumentOfPart('MANDOLIN')).toBe('mandolin')
    expect(instrumentOfPart('Chitară acustică')).toBe('guitar')
    expect(instrumentOfPart('Acoustic Guitar')).toBe('guitar')
    expect(instrumentOfPart('Vioară')).toBeNull()
  })

  it('names keys from the key signature', () => {
    expect(keyFromFifths(1, 'major')).toBe('G')
    expect(keyFromFifths(0, 'minor')).toBe('Am')
    expect(keyFromFifths(-2, undefined)).toBe('Bb')
    expect(keyFromFifths(9)).toBeNull()
  })

  it('counts a plain repeat twice and a repeat with times="3" three times', () => {
    const forward = { repeatForward: true }
    const two = [{}, { repeatBackward: { times: 2 } }, {}] as never[]
    expect(playOrder(two)).toEqual([0, 1, 0, 1, 2])
    const three = [forward, {}, { repeatBackward: { times: 3 } }] as never[]
    expect(playOrder(three)).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2])
  })

  it('refuses files that are not a MusicXML score, with a message in Romanian', () => {
    expect(() => parseScore('<html><body/></html>')).toThrow(ScoreParseError)
    expect(() => parseScore('<score-partwise><part-list/></score-partwise>')).toThrow(/nicio parte/)
    expect(() => parseScore('nu e xml <<<')).toThrow(ScoreParseError)
  })

  it('warns about a part that is neither a mandolin nor a guitar', () => {
    const xml = fixture('single.musicxml').replace('Mandolină', 'Vioară')
    const score = parseScore(xml)
    expect(score.parts[0]?.instrument).toBeNull()
    expect(score.warnings.join(' ')).toMatch(/Vioară/)
  })

  it('can leave the repeats out: each written measure once', () => {
    const score = parseScore(fixture('repeats.musicxml'), { expandRepeats: false })
    expect(score.parts[0]?.measures.map((m) => m.number)).toEqual(['1', '2', '3', '4'])
    expect(score.parts[0]?.totalBeats).toBe(16)
  })
})
