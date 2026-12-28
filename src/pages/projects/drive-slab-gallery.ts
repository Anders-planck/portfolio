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
  /** The fill of the bar at the foot, if there is one. */
  bar?: HTMLElement | null
}

/** How far the row leans at the window's edges: the published card tilt. */
export interface SlabGalleryTilt {
  pitchDeg: number
  yawDeg: number
}

/** Leans the row of slabs toward a mouse pointer. */
function followPointer(
  row: HTMLElement,
  { pitchDeg, yawDeg }: SlabGalleryTilt,
) {
  const tilt = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      const across = (event.clientX / window.innerWidth) * 2 - 1
      const down = (event.clientY / window.innerHeight) * 2 - 1
      row.style.transform = `rotateX(${(-down * pitchDeg).toFixed(2)}deg) rotateY(${(across * yawDeg).toFixed(2)}deg)`
    }
  }
  window.addEventListener('pointermove', tilt, { passive: true })
  return () => {
    window.removeEventListener('pointermove', tilt)
    row.style.removeProperty('transform')
  }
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
  { section, slabs, bar }: SlabGalleryElements,
  onCentredChange: (centredIndex: number) => void,
  tilt: SlabGalleryTilt,
): SlabGalleryDrive {
  let pendingFrameId = 0
  let centredIndex = -1
  let hoveredIndex = -1

  const draw = () => {
    pendingFrameId = 0
    const progress = readScrollProgress(section)
    bar?.style.setProperty(
      'width',
      `${String(Math.round(Math.min(Math.max(progress, 0), 1) * 100))}%`,
    )
    const position = toCentredSlabPosition(progress, slabs.length)
    slabs.forEach((slab, slabIndex) => {
      const pose = toSlabPose(slabIndex - position, slabIndex === hoveredIndex)
      slab.style.transform = pose.transform
      slab.style.opacity = String(pose.opacity)
      slab.style.zIndex = String(pose.zIndex)
      slab.style.filter = pose.filter
      // A slab that is gone is not clickable; the keyboard still reaches it.
      slab.style.pointerEvents = pose.opacity === 0 ? 'none' : ''
      slab.dataset.centred = String(
        pose.isCentred || slabIndex === hoveredIndex,
      )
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
  const hover = (slabIndex: number) => () => {
    hoveredIndex = slabIndex
    scheduleDraw()
  }
  const hoverListeners = slabs.map((slab, slabIndex) => {
    const enter = hover(slabIndex)
    const leave = hover(-1)
    slab.addEventListener('pointerenter', enter)
    slab.addEventListener('pointerleave', leave)
    return () => {
      slab.removeEventListener('pointerenter', enter)
      slab.removeEventListener('pointerleave', leave)
    }
  })
  window.addEventListener('scroll', scheduleDraw, { passive: true })
  window.addEventListener('resize', scheduleDraw)
  draw()
  // Poses ease from here on; the first ones are where the slabs start.
  section.getBoundingClientRect()
  slabs.forEach((slab) => {
    slab.dataset.posed = 'true'
  })
  const row = slabs[0]?.parentElement
  const stopTilt = row ? followPointer(row, tilt) : undefined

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
      stopTilt?.()
      hoverListeners.forEach((remove) => {
        remove()
      })
      slabs.forEach((slab) => {
        slab.style.removeProperty('transform')
        slab.style.removeProperty('opacity')
        slab.style.removeProperty('z-index')
        slab.style.removeProperty('filter')
        slab.style.removeProperty('pointer-events')
        slab.removeAttribute('data-centred')
        slab.removeAttribute('data-posed')
      })
    },
  }
}
