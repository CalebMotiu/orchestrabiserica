import { useLayoutEffect, type RefObject } from 'react'
import { useNavigationType } from 'react-router'
import type { InstrumentId } from '@/i18n/ro'

export const mapScrollKey = (instrument: InstrumentId) => `ob:lesson-map-scroll:${instrument}`

function readSaved(key: string): number | undefined {
  try {
    const value = sessionStorage.getItem(key)
    return value === null ? undefined : Number(value)
  } catch {
    return undefined
  }
}

/**
 * Keeps the map's scroll position: coming back (browser back, or a reload)
 * restores where the kid was; arriving fresh (from home) centres the next lesson.
 * The page itself scrolls (window), so the position is saved per instrument.
 */
export function useMapScroll(instrument: InstrumentId, nextNode: RefObject<HTMLElement | null>) {
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    const key = mapScrollKey(instrument)
    const saved = navigationType === 'POP' ? readSaved(key) : undefined
    if (saved !== undefined && Number.isFinite(saved)) {
      window.scrollTo({ top: saved })
    } else {
      nextNode.current?.scrollIntoView?.({ block: 'center' })
    }

    let frame = 0
    const save = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        try {
          sessionStorage.setItem(key, String(Math.round(window.scrollY)))
        } catch {
          // Storage full or blocked: the map still works, it just starts at the next lesson.
        }
      })
    }
    window.addEventListener('scroll', save, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', save)
    }
    // Only when the map opens: progress changes must not jump the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instrument])
}
