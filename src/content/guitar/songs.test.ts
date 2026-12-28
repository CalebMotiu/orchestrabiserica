import { parseEvents } from '@/core/rhythm'
import { chordsOf, melodyOf, NOAPTE, song, songStaff, tempoOf } from './songs'

describe('hymns from docs/melodies (E9)', () => {
  it('reads the chord at the start of each bar, carried over when the score repeats it', () => {
    expect(chordsOf(5, 2, 9)).toEqual(['G', 'C', 'D', 'G', 'G', 'C', 'D', 'G'])
    // "Domnul e bun" bar 3 holds D and moves to D7 on beat 4.
    expect(chordsOf(1, 2, 3)).toEqual(['D', 'D'])
    expect(song(1).measures[2]?.changes).toEqual([[3, 'D7']])
  })

  it('brings the tune an octave down for the guitar, bar by bar', () => {
    expect(melodyOf(2, 1, 1)).toBe('G4:q G4:q B4:q B4:q')
    expect(melodyOf(2, 1, 4, -1)).toBe('G3:q G3:q B3:q B3:q A3:w A3:q A3:q C4:q C4:q B3:w')
  })

  it('puts the chord symbol above the note where it starts, once while it lasts', () => {
    const staff = songStaff(3, 1, 4, -1)
    const events = parseEvents(staff.events)
    expect(staff.chords).toHaveLength(events.length)
    // Bar 1 is G then D on beat 3; bar 2 G; bar 3 C; bar 4 D.
    expect(staff.chords.filter(Boolean)).toEqual(['G', 'D', 'G', 'C', 'D'])
    expect(staff.chords[0]).toBe('G')
    expect(staff.chords[2]).toBe('D')
  })

  it('every bar of every song fills its time signature', () => {
    const beats = { '4/4': 4, '3/4': 3, '2/4': 2, '6/8': 3 } as const
    const duration: Record<string, number> = { w: 4, 'h.': 3, h: 2, 'q.': 1.5, q: 1, '8': 0.5 }
    for (const id of [1, 2, 3, 5, 9, 10, 18, 23, 34]) {
      const s = song(id)
      s.measures.forEach((m, i) => {
        if (i === 0 || i === s.measures.length - 1) return // pickup and closing bar may be short
        if (!m.melody) return
        const total = m.melody
          .split(' ')
          .reduce((sum, t) => sum + (duration[t.replace(/~$/, '').split(':')[1] ?? 'q'] ?? 0), 0)
        expect(total, `${s.title} bar ${i + 1}`).toBe(beats[s.timeSig])
      })
    }
  })

  it('O noapte preasfințită is a guitar part in 3/4 without a tune; repeats at bar 25', () => {
    const s = song(NOAPTE)
    expect(s.timeSig).toBe('3/4')
    expect(s.measures).toHaveLength(48)
    expect(chordsOf(NOAPTE, 1, 24)).toEqual(chordsOf(NOAPTE, 25, 48))
    expect(() => melodyOf(NOAPTE, 1, 4)).toThrow(/no tune/)
  })

  it('refuses bars that are not in the song; beginners play at most 70 BPM', () => {
    expect(() => chordsOf(5, 2, 99)).toThrow(RangeError)
    expect(tempoOf(10)).toBe(70)
    expect(tempoOf(1)).toBe(60)
  })
})
