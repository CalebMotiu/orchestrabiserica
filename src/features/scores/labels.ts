import { keyNameRo, parseKey } from '@/core/scales'

/** 'G' → 'Sol major', 'Am' → 'La minor'; null when the key is unknown. */
export function keyNameOf(key: string | null): string | null {
  if (!key) return null
  try {
    return keyNameRo(parseKey(key))
  } catch {
    return null
  }
}
