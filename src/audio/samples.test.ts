/**
 * The recorded guitar and mandolin: every note the sampler is told about must exist as a
 * file under the pitch its name claims. A mislabelled file (the mandolin "D5" was really a
 * D♯5) makes every note shifted from it sound out of tune.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { SAMPLED } from './engine'

const ROOT = join(__dirname, '..', '..', 'public', 'audio')

describe.each(Object.values(SAMPLED))('sampled voice $dir', (spec) => {
  it('has a file for every declared note', () => {
    for (const note of spec.notes.split(' ')) {
      expect(existsSync(join(ROOT, spec.dir, `${note}.mp3`)), note).toBe(true)
    }
  })
})

it('keeps the measured D♯5 under its true name (mandolin)', () => {
  expect(SAMPLED.mandolinSampled.notes.split(' ')).toContain('Ds5')
  expect(SAMPLED.mandolinSampled.notes.split(' ')).not.toContain('D5')
  expect(existsSync(join(ROOT, 'mandolin', 'D5.mp3'))).toBe(false)
})
