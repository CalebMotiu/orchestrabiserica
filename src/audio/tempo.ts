/**
 * E4-05 — Tempo map: when each beat falls on the audio clock.
 *
 * Beat times are computed from the segment they belong to (start time + beats ×
 * seconds per beat), never by adding intervals one after another, so there is no
 * rounding drift however long the metronome runs. A tempo change starts a new
 * segment at a beat, keeping that beat where it was.
 */

export const BPM_MIN = 40
export const BPM_MAX = 200
export const BPM_DEFAULT = 80

/** Rounds to a whole BPM inside 40–200. */
export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return BPM_DEFAULT
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)))
}

export interface TempoSegment {
  /** First beat of the segment (beats may be negative during a count-in). */
  beat: number
  /** Audio-clock time of that beat, in seconds. */
  time: number
  bpm: number
}

/** Segments sorted by beat; never empty. */
export type TempoMap = readonly TempoSegment[]

export function createTempoMap(time: number, bpm: number, beat = 0): TempoMap {
  return [{ beat, time, bpm }]
}

function segmentForBeat(map: TempoMap, beat: number): TempoSegment {
  let found = map[0] as TempoSegment
  for (const s of map) if (s.beat <= beat) found = s
  return found
}

/** Audio-clock time of a (possibly fractional) beat. */
export function timeOfBeat(map: TempoMap, beat: number): number {
  const s = segmentForBeat(map, beat)
  return s.time + ((beat - s.beat) * 60) / s.bpm
}

/** Beat position (fractional) at an audio-clock time: the inverse of timeOfBeat. */
export function beatAtTime(map: TempoMap, time: number): number {
  let found = map[0] as TempoSegment
  for (const s of map) if (s.time <= time) found = s
  return found.beat + ((time - found.time) * found.bpm) / 60
}

/** New map where `bpm` applies from `fromBeat` on; that beat keeps its time. */
export function changeTempo(map: TempoMap, bpm: number, fromBeat: number): TempoMap {
  const time = timeOfBeat(map, fromBeat)
  const kept = map.filter((s) => s.beat < fromBeat)
  return [...kept, { beat: fromBeat, time, bpm }]
}

/** Tempo in force at a beat. */
export function bpmAtBeat(map: TempoMap, beat: number): number {
  return segmentForBeat(map, beat).bpm
}
