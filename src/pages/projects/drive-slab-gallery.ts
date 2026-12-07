import {
  toCentredSlabPosition,
  toProgressOfSlab,
} from './to-slab-gallery-scroll'
import { toSlabPose } from './to-slab-pose'

export interface SlabGalleryElements {
  /** As tall as the gallery's scroll: its top and height give the progress. */
  section: HTMLElement
  /** The slabs, in order. */
  slabs: readonly HTMLElement[]
}

export interface SlabGalleryDrive {
  /** Scrolls the page so the slab at `slabIndex` is at the middle. */
  centreSlab: (slabIndex: number) => void
  /** Puts every slab back where the layout puts it. */
  stop: () => void
}

/** How far the section has scrolled through its sticky stage, 0 to 1. */
function readScrollProgress(section: HTMLElement): number {
  const scrollableLength = section.offsetHeight - window.innerHeight
  return scrollableLength <= 0
    ? 0
    : -section.getBoundingClientRect().top / scrollableLength
}

/**
 * Drives the Lavori gallery: scroll moves the row of slabs, the one at the
 * middle faces front and shows its details. Each frame writes the poses
 * straight to the elements; `onCentredChange` fires only when another slab
 * comes to the middle, so React renders once per slab passed, never per
 * frame.
 */
export function driveSlabGallery(
  { section, slabs }: SlabGalleryElements,
  onCentredChange: (centredIndex: number) => void,
): SlabGalleryDrive {
  let pendingFrameId = 0
  let centredIndex = -1

  const draw = () => {
    pendingFrameId = 0
    const position = toCentredSlabPosition(
      readScrollProgress(section),
      slabs.length,
    )
    slabs.forEach((slab, slabIndex) => {
      const pose = toSlabPose(slabIndex - position)
      slab.style.transform = pose.transform
      slab.style.opacity = String(pose.opacity)
      slab.style.zIndex = String(pose.zIndex)
      // A slab that is gone is not clickable; the keyboard still reaches it.
      slab.style.pointerEvents = pose.opacity === 0 ? 'none' : ''
      slab.dataset.centred = String(pose.isCentred)
    })
    const nearest = Math.round(position)
    if (nearest !== centredIndex) {
      centredIndex = nearest
      onCentredChange(nearest)
    }
  }
  const scheduleDraw = () => {
    if (pendingFrameId === 0) {
      pendingFrameId = requestAnimationFrame(draw)
    }
  }
  window.addEventListener('scroll', scheduleDraw, { passive: true })
  window.addEventListener('resize', scheduleDraw)
  draw()

  return {
    centreSlab: (slabIndex) => {
      const scrollableLength = section.offsetHeight - window.innerHeight
      const sectionTop = section.getBoundingClientRect().top + window.scrollY
      window.scrollTo({
        top:
          sectionTop +
          toProgressOfSlab(slabIndex, slabs.length) * scrollableLength,
        behavior: 'smooth',
      })
    },
    stop: () => {
      window.removeEventListener('scroll', scheduleDraw)
      window.removeEventListener('resize', scheduleDraw)
      cancelAnimationFrame(pendingFrameId)
      slabs.forEach((slab) => {
        slab.style.removeProperty('transform')
        slab.style.removeProperty('opacity')
        slab.style.removeProperty('z-index')
        slab.style.removeProperty('pointer-events')
        slab.removeAttribute('data-centred')
      })
    },
  }
}
