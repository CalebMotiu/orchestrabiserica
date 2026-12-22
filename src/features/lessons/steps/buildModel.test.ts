import { describe, expect, it } from 'vitest'
import { parseChordSymbol } from '@/core/chords'
import { getInstrumentConfig } from '@/core/instruments'
import { nameRo, parse, toMidi, type Pitch } from '@/core/pitch'
import { parseKey, type PitchClass } from '@/core/scales'
import {
  checkChordNotes,
  checkDegrees,
  checkScaleMidis,
  checkScaleNotes,
  checkTranspose,
  chordOptions,
  chordOutcome,
  degreeOptions,
  degreesOutcome,
  pitchAbove,
  scaleButtons,
  scaleFixes,
  scaleOutcome,
  scaleTarget,
  shuffle,
  spellInScale,
  transposeOptions,
  transposeOutcome,
} from './buildModel'

const pc = (name: string): PitchClass => {
  const { step, alter } = parse(`${name}4`)
  return { step, alter }
}
const names = (items: readonly (PitchClass | Pitch)[]) =>
  items.map((p) => nameRo({ ...p, octave: 4 })).join(' ')
const chords = (...symbols: string[]) => symbols.map(parseChordSymbol)
const C = parse('C4')
const G = parse('G3')

describe('build a scale (M26)', () => {
  it('the target is the E3 scale', () => {
    expect(names(scaleTarget(C, 'major'))).toBe('Do Re Mi Fa Sol La Si Do')
    expect(names(scaleTarget(G, 'major'))).toBe('Sol La Si Do Re Mi Fa♯ Sol')
  })

  it('buttons: the eight notes, plus the natural of each altered one, shuffled', () => {
    const plain = scaleButtons(scaleTarget(C, 'major'), () => 0)
    expect(plain).toHaveLength(8)
    expect(
      names(plain.map((b) => b.note))
        .split(' ')
        .sort(),
    ).toEqual('Do Do Fa La Mi Re Si Sol'.split(' '))
    const inG = scaleButtons(scaleTarget(G, 'major'))
    expect(inG.map((b) => nameRo({ ...b.note, octave: 4 }))).toContain('Fa')
    expect(inG.map((b) => nameRo({ ...b.note, octave: 4 }))).toContain('Fa♯')
    expect(new Set(inG.map((b) => b.id)).size).toBe(9)
  })

  it('checks notes in order, as spelled', () => {
    const target = scaleTarget(G, 'major')
    const right = target.map(({ step, alter }) => ({ step, alter }))
    expect(checkScaleNotes(target, right).correct).toBe(true)
    const wrongFa = right.map((n, i) => (i === 6 ? pc('F') : n))
    expect(checkScaleNotes(target, wrongFa)).toEqual({
      correct: false,
      slots: [true, true, true, true, true, true, false, true],
    })
    const swapped = [...right]
    ;[swapped[1], swapped[2]] = [swapped[2] as PitchClass, swapped[1] as PitchClass]
    expect(checkScaleNotes(target, swapped).slots.filter((s) => !s)).toHaveLength(2)
    expect(checkScaleNotes(target, right.slice(0, 5)).correct).toBe(false)
  })

  it('a wrong scale explains the answer and the formula', () => {
    const target = scaleTarget(C, 'major')
    const outcome = scaleOutcome(checkScaleNotes(target, []), C, 'major')
    expect(outcome).toMatchObject({ correct: false, score: 0 })
    expect(outcome.message).toBe(
      'Gama Do major: Do Re Mi Fa Sol La Si Do. Formula: ton-ton-semiton-ton-ton-ton-semiton.',
    )
    expect(scaleOutcome(checkScaleNotes(target, target), C, 'major')).toEqual({
      correct: true,
      score: 1,
    })
  })

  it('on the fretboard: any octave of the tonic, then the right steps', () => {
    const up = (from: number) => [0, 2, 4, 5, 7, 9, 11, 12].map((s) => from + s)
    expect(checkScaleMidis(C, 'major', up(60)).correct).toBe(true)
    expect(checkScaleMidis(C, 'major', up(72)).correct).toBe(true)
    // Starts on Re: every slot wrong.
    expect(checkScaleMidis(C, 'major', up(62)).slots.some(Boolean)).toBe(false)
    // Fa♯ instead of Fa (a G-major step in C).
    const sharpFour = up(60).map((m, i) => (i === 3 ? m + 1 : m))
    expect(checkScaleMidis(C, 'major', sharpFour).slots).toEqual([
      true,
      true,
      true,
      false,
      true,
      true,
      true,
      true,
    ])
    // G major from the open Sol string of a mandolin.
    const g = scaleTarget(G, 'major').map(toMidi)
    expect(checkScaleMidis(G, 'major', g).correct).toBe(true)
    expect(checkScaleMidis(G, 'minor', g).correct).toBe(false)
  })

  it('shows where a wrong fretboard note should have been', () => {
    const mandolin = getInstrumentConfig('mandolin')
    const at = (string: number, fret: number) => ({
      string,
      fret,
      midi: toMidi(mandolin.strings[string] as Pitch) + fret,
    })
    // Sol major from the open Sol string, with Fa (Re string fret 3) instead of Fa♯.
    const taps = [
      [0, 0],
      [0, 2],
      [0, 4],
      [0, 5],
      [1, 0],
      [1, 2],
      [1, 3],
      [1, 5],
    ].map(([s, f]) => at(s as number, f as number))
    expect(scaleFixes(G, 'major', taps, mandolin, [0, 7])).toEqual([
      { slot: 6, string: 1, fret: 4 },
    ])
    // Do tapped as the open Re string: Do does not fit on that string, so it goes to Sol fret 5.
    const low = taps.map((t, i) => (i === 3 ? at(1, 0) : t))
    expect(scaleFixes(G, 'major', low, mandolin, [0, 7])).toEqual([
      { slot: 3, string: 0, fret: 5 },
      { slot: 6, string: 1, fret: 4 },
    ])
    expect(
      scaleFixes(
        G,
        'major',
        taps.map((t, i) => (i === 6 ? at(1, 4) : t)),
        mandolin,
        [0, 7],
      ),
    ).toEqual([])
  })

  it('names tapped notes as the scale spells them', () => {
    const target = scaleTarget(G, 'major')
    expect(spellInScale(66, target)).toEqual(pc('F#'))
    expect(spellInScale(65, target)).toEqual(pc('F'))
    expect(spellInScale(61, target)).toEqual(pc('C#'))
  })

  it('plays a button at or above the tonic', () => {
    expect(pitchAbove(pc('A'), C)).toEqual(parse('A4'))
    expect(pitchAbove(pc('C'), C)).toEqual(parse('C4'))
    expect(pitchAbove(pc('E'), G)).toEqual(parse('E4'))
  })
})

describe('pick the notes of a chord (C33)', () => {
  it('offers the naturals and the chord’s altered notes', () => {
    expect(names(chordOptions(parseChordSymbol('Dm')))).toBe('Do Re Mi Fa Sol La Si')
    expect(names(chordOptions(parseChordSymbol('D')))).toBe('Do Re Mi Fa Fa♯ Sol La Si')
    expect(names(chordOptions(parseChordSymbol('Bb')))).toBe('Do Re Mi Fa Sol La Si♭ Si')
  })

  it('order is free; spelling and completeness count', () => {
    const dm = parseChordSymbol('Dm')
    expect(checkChordNotes(dm, [pc('A'), pc('D'), pc('F')]).correct).toBe(true)
    const d = parseChordSymbol('D')
    const wrong = checkChordNotes(d, [pc('D'), pc('F'), pc('A')])
    expect(wrong.correct).toBe(false)
    expect(names(wrong.extra)).toBe('Fa')
    expect(names(wrong.missed)).toBe('Fa♯')
    expect(checkChordNotes(dm, [pc('D'), pc('F')]).missed).toHaveLength(1)
  })

  it('scores hits minus wrong picks and names the notes', () => {
    const d = parseChordSymbol('D')
    const outcome = chordOutcome(d, checkChordNotes(d, [pc('D'), pc('F'), pc('A')]))
    expect(outcome.score).toBeCloseTo(1 / 3)
    expect(outcome.message).toBe('D (Re major) are notele Re, Fa♯, La.')
    expect(chordOutcome(d, checkChordNotes(d, [pc('D'), pc('F#'), pc('A')]))).toEqual({
      correct: true,
      score: 1,
    })
  })
})

describe('degrees under a progression (C35)', () => {
  const key = parseKey('C')

  it('the buttons are the key’s numerals', () => {
    expect(degreeOptions(key).map((o) => o.roman)).toEqual([
      'I',
      'ii',
      'iii',
      'IV',
      'V',
      'vi',
      'vii°',
    ])
    expect(degreeOptions(parseKey('G'))[3]).toEqual({ degree: 4, roman: 'IV' })
  })

  it('checks each chord by its degree, a seventh chord included', () => {
    const progression = chords('C', 'F', 'G7', 'Am', 'C')
    expect(checkDegrees(key, progression, [1, 4, 5, 6, 1]).correct).toBe(true)
    expect(checkDegrees(key, progression, [1, 5, 5, 6, undefined])).toEqual({
      correct: false,
      slots: [true, false, true, true, false],
    })
  })

  it('a mistake shows every numeral', () => {
    const progression = chords('C', 'F', 'G7', 'C')
    const outcome = degreesOutcome(checkDegrees(key, progression, [1, 4, 4, 1]), key, progression)
    expect(outcome.score).toBe(0.75)
    expect(outcome.message).toBe('În Do major: C = I, F = IV, G7 = V7, C = I.')
  })
})

describe('transpose (C43)', () => {
  const from = parseKey('C')
  const to = parseKey('G')

  it('offers the new key’s chords, plus answers outside it', () => {
    const options = transposeOptions(from, to, chords('C', 'F', 'G7', 'C'))
    expect(options.map((c) => c.root.step + c.quality)).toEqual([
      'Gmaj',
      'Amin',
      'Bmin',
      'Cmaj',
      'Dmaj',
      'Emin',
      'Fdim',
      'D7',
    ])
  })

  it('C F G C in Do becomes G C D G in Sol', () => {
    const progression = chords('C', 'F', 'G', 'C')
    expect(checkTranspose(from, to, progression, chords('G', 'C', 'D', 'G')).correct).toBe(true)
    const check = checkTranspose(from, to, progression, chords('G', 'F', 'D', 'G'))
    expect(check.slots).toEqual([true, false, true, true])
    expect(transposeOutcome(check, from, to, progression).message).toBe('În Sol major: G C D G.')
  })

  it('keeps the chord quality', () => {
    const progression = chords('Am', 'Dm', 'G7')
    expect(checkTranspose(from, to, progression, chords('Em', 'Am', 'D7')).correct).toBe(true)
    expect(checkTranspose(from, to, progression, chords('E', 'Am', 'D')).correct).toBe(false)
  })
})

describe('shuffle', () => {
  it('keeps every item', () => {
    const items = [1, 2, 3, 4, 5]
    expect(shuffle(items).sort()).toEqual(items)
    expect(shuffle(items, () => 0)).not.toEqual(items)
  })
})
