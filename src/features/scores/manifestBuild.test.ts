// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DOMParser } from '@xmldom/xmldom'
import { zipSync, strToU8 } from 'fflate'
import { buildManifest, ScoreFileError, scoreId, xmlOf } from './manifestBuild'

const parser = new DOMParser({
  onError: (level, message) => {
    if (level !== 'warning') throw new Error(String(message))
  },
}) as unknown as Parameters<typeof buildManifest>[1]

const dir = join(process.cwd(), 'public/scores')
const fixture = (name: string) =>
  readFileSync(join(process.cwd(), 'src/features/scores/fixtures', name), 'utf8')

const MINIMAL = fixture('single.musicxml')

describe('score manifest (E10-01)', () => {
  it('lists every score in public/scores with title, key, meter, tempo and parts', () => {
    const names = readdirSync(dir).filter((n) => /\.(musicxml|mxl)$/.test(n))
    const manifest = buildManifest(
      names.map((name) => ({ name, bytes: new Uint8Array(readFileSync(join(dir, name))) })),
      parser,
    )
    expect(manifest.scores).toHaveLength(names.length)
    const o = manifest.scores.find((s) => s.id === '09-o-mantuitorule')
    expect(o).toMatchObject({ title: 'O, MÂNTUITORULE', key: 'G', timeSig: '3/4', bpm: 80 })
    expect(o?.parts.map((p) => p.instrument)).toEqual(['guitar', 'mandolin'])
    expect(manifest.scores.map((s) => s.file)).toEqual(
      [...names].sort((a, b) => a.localeCompare(b)),
    )
  })

  it('reads .mxl files: the zip names the score in META-INF/container.xml', () => {
    const container =
      '<container><rootfiles><rootfile full-path="partitura.xml"/></rootfiles></container>'
    const mxl = zipSync({
      'META-INF/container.xml': strToU8(container),
      'partitura.xml': strToU8(MINIMAL),
    })
    expect(xmlOf('cântec.mxl', mxl)).toBe(MINIMAL)
    const manifest = buildManifest([{ name: 'Cântec.mxl', bytes: mxl }], parser)
    expect(manifest.scores[0]).toMatchObject({ id: 'cantec', title: 'Melodie scurtă', key: 'Am' })
  })

  it('a malformed file fails with its name in the message', () => {
    const broken = [
      { name: 'stricat.musicxml', bytes: strToU8('<score-partwise><part-list></score-partwise>') },
    ]
    expect(() => buildManifest(broken, parser)).toThrow(ScoreFileError)
    expect(() => buildManifest(broken, parser)).toThrow(/^stricat\.musicxml:/)
    const notXml = [{ name: 'altceva.musicxml', bytes: strToU8('<html/>') }]
    expect(() => buildManifest(notXml, parser)).toThrow(/altceva\.musicxml: .*score-partwise/)
    const badZip = [{ name: 'zip.mxl', bytes: strToU8('nu e zip') }]
    expect(() => buildManifest(badZip, parser)).toThrow(/zip\.mxl: .*ZIP/)
  })

  it('refuses the id that the file preview uses', () => {
    const files = [{ name: 'Preview.musicxml', bytes: strToU8(MINIMAL) }]
    expect(() => buildManifest(files, parser)).toThrow(/Preview\.musicxml: .*rezervat/)
  })

  it('ids are plain slugs, and two files that give the same id are refused', () => {
    expect(scoreId('09 O MÂNTUITORULE.mxl')).toBe('09-o-mantuitorule')
    const same = [
      { name: 'Cântec.musicxml', bytes: strToU8(MINIMAL) },
      { name: 'cantec.mxl', bytes: zipSync({ 'a.xml': strToU8(MINIMAL) }) },
    ]
    expect(() => buildManifest(same, parser)).toThrow(/același nume/)
  })
})
