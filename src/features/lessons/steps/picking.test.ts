import { TIME_SIGNATURES, parseEvents } from '@/core/rhythm'
import { pickingArrows } from './picking'

const arrows = (text: string, sig: keyof typeof TIME_SIGNATURES = '4/4') =>
  pickingArrows(parseEvents(text), TIME_SIGNATURES[sig])

describe('pickingArrows', () => {
  it('quarters are all down strokes', () => {
    expect(arrows('A4:q A4:q A4:q A4:q')).toEqual(['down', 'down', 'down', 'down'])
  })

  it('eighths go down on the beat and up between the beats', () => {
    expect(arrows('A4:8 A4:8 A4:8 A4:8 A4:h')).toEqual(['down', 'up', 'down', 'up', 'down'])
  })

  it('a quarter among eighths keeps its down stroke on the beat', () => {
    expect(arrows('A4:q A4:8 A4:8 A4:q A4:q')).toEqual(['down', 'down', 'up', 'down', 'down'])
  })

  it('a dotted quarter then an eighth: the eighth is the up stroke', () => {
    expect(arrows('A4:q. A4:8 A4:h')).toEqual(['down', 'up', 'down'])
  })

  it('sixteenths alternate on every sixteenth', () => {
    expect(arrows('A4:16 A4:16 A4:16 A4:16 A4:h A4:q')).toEqual([
      'down',
      'up',
      'down',
      'up',
      'down',
      'down',
    ])
  })

  it('rests have no arrow', () => {
    expect(arrows('A4:8 r:8 A4:q A4:h')).toEqual(['down', null, 'down', 'down'])
  })
})
