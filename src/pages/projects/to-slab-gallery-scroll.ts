/** How far the page scrolls to pass one slab, in viewport heights. */
const VIEWPORTS_PER_SLAB = 37 / 72

/**
 * How much scroll the gallery adds after its first screen, in viewport
 * heights: it grows with the number of slabs shown (resolution 5), so
 * filtering down shortens it.
 */
export function toGalleryScrollLengthInViewports(slabCount: number): number {
  return Math.max(slabCount - 1, 0) * VIEWPORTS_PER_SLAB
}

/**
 * The slab at the middle of the stage for a scroll `progress` (0 at the top
 * of the gallery, 1 at its end): a fraction while one slab passes another.
 */
export function toCentredSlabPosition(
  progress: number,
  slabCount: number,
): number {
  if (slabCount <= 1) {
    return 0
  }
  const clamped = Math.min(Math.max(progress, 0), 1)
  return clamped * (slabCount - 1)
}

/** The scroll progress that puts the slab at `slabIndex` in the middle. */
export function toProgressOfSlab(slabIndex: number, slabCount: number): number {
  return slabCount <= 1 ? 0 : slabIndex / (slabCount - 1)
}
