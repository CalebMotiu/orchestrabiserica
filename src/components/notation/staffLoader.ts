/** Lazy loader for the VexFlow renderer (E4-03), shared by every Staff on the page. */
export type RendererModule = typeof import('./renderStaff')
let rendererPromise: Promise<RendererModule> | undefined

/** Loads VexFlow once and waits for the Bravura font, so glyphs are measured correctly. */
export function loadStaffRenderer(): Promise<RendererModule> {
  rendererPromise ??= import('./renderStaff').then(async (mod) => {
    if ('fonts' in document) await document.fonts.load('30px Bravura').catch(() => undefined)
    return mod
  })
  return rendererPromise
}
