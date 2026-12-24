/**
 * Saves a text file for the user. On phones (coarse pointer) the share sheet is
 * used when it accepts files, because installed iOS/Android web apps handle blob
 * downloads poorly; elsewhere a normal download starts.
 */
export type SaveResult = 'downloaded' | 'shared' | 'cancelled'

export async function saveTextFile(
  name: string,
  text: string,
  type = 'application/json',
): Promise<SaveResult> {
  const file = new File([text], name, { type })
  const coarse = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false
  if (coarse && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Share refused for another reason: fall back to a download.
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}

/** Reads a picked file as text. */
export function readFileText(file: Blob): Promise<string> {
  return file.text()
}
