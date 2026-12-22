/** How far the page scrolls to pass one slab, in viewport heights. */
const VIEWPORTS_PER_SLAB = 37 / 72
/** Closer than this to a slab (about 2px of scroll) is on it. */
const RESTING_WITHIN_SLABS = 0.005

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
  const position = clamped * (slabCount - 1)
  const nearest = Math.round(position)
  // A scroll position is whole pixels, a slab's place may not be: without
  // this the pose's air around the middle jumps aside at rest.
  return Math.abs(position - nearest) < RESTING_WITHIN_SLABS
    ? nearest
    : position
}

/** The scroll progress that puts the slab at `slabIndex` in the middle. */
export function toProgressOfSlab(slabIndex: number, slabCount: number): number {
  return slabCount <= 1 ? 0 : slabIndex / (slabCount - 1)
}
