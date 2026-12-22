/**
 * The ring over a slab, which is 8px larger than over the other labels
 * (mockup Home: 92 over a slab, 84 over the Block).
 */
export function toWideCursorDiameterPx(labelDiameterPx: number): number {
  return labelDiameterPx + 8
}
