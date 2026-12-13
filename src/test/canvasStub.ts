/**
 * jsdom has no canvas. VexFlow measures glyphs and text with a 2D context, so tests
 * that render a Staff install this stub: widths are approximate but deterministic.
 */
export function installCanvasStub() {
  const context = {
    font: '',
    measureText: (text: string) => ({
      width: text.length * 10,
      actualBoundingBoxAscent: 8,
      actualBoundingBoxDescent: 2,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: text.length * 10,
      fontBoundingBoxAscent: 8,
      fontBoundingBoxDescent: 2,
    }),
  }
  HTMLCanvasElement.prototype.getContext = (() => context) as never
}
