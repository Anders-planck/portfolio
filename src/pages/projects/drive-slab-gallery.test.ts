// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { driveSlabGallery } from './drive-slab-gallery'

const VIEWPORT_HEIGHT = 800
const SECTION_HEIGHT = 2400
const TILT = { pitchDeg: 5, yawDeg: 8 }

function mountGallery(slabCount: number, sectionTop: number) {
  const section = document.createElement('section')
  Object.defineProperty(section, 'offsetHeight', { value: SECTION_HEIGHT })
  section.getBoundingClientRect = () => ({ top: sectionTop }) as DOMRect
  const slabs = Array.from({ length: slabCount }, () =>
    document.createElement('div'),
  )
  return { section, slabs }
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT)
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    callback()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('at the top of the gallery the first slab is centred and shows its details', () => {
  const { section, slabs } = mountGallery(3, 0)
  const onCentredChange = vi.fn()

  driveSlabGallery({ section, slabs }, onCentredChange, TILT)

  expect(onCentredChange).toHaveBeenCalledExactlyOnceWith(0)
  expect(slabs.map((slab) => slab.dataset.centred)).toEqual([
    'true',
    'false',
    'false',
  ])
  expect(slabs[0]?.style.opacity).toBe('1')
})

test('scrolling to the end of the gallery centres the last slab', () => {
  const { section, slabs } = mountGallery(
    3,
    -(SECTION_HEIGHT - VIEWPORT_HEIGHT),
  )
  const onCentredChange = vi.fn()

  driveSlabGallery({ section, slabs }, onCentredChange, TILT)

  expect(onCentredChange).toHaveBeenCalledExactlyOnceWith(2)
  expect(slabs[2]?.dataset.centred).toBe('true')
})

test('centring a slab scrolls the page to where that slab is in the middle', () => {
  const { section, slabs } = mountGallery(3, 0)
  const scrollTo = vi.fn()
  vi.stubGlobal('scrollTo', scrollTo)
  const drive = driveSlabGallery({ section, slabs }, vi.fn(), TILT)

  drive.centreSlab(1)

  expect(scrollTo).toHaveBeenCalledWith({
    top: (SECTION_HEIGHT - VIEWPORT_HEIGHT) / 2,
    behavior: 'smooth',
  })
})

test('the row leans toward the mouse as far as the published tilt says', () => {
  const { section, slabs } = mountGallery(2, 0)
  const row = document.createElement('div')
  row.append(...slabs)
  vi.stubGlobal('innerWidth', 1000)
  driveSlabGallery({ section, slabs }, vi.fn(), { pitchDeg: 10, yawDeg: 4 })

  window.dispatchEvent(
    new PointerEvent('pointermove', {
      pointerType: 'mouse',
      clientX: 1000,
      clientY: 0,
    }),
  )

  expect(row.style.transform).toBe('rotateX(10.00deg) rotateY(4.00deg)')
})

test('stopping puts the slabs back to the layout', () => {
  const { section, slabs } = mountGallery(2, 0)
  const drive = driveSlabGallery({ section, slabs }, vi.fn(), TILT)

  drive.stop()

  expect(slabs[0]?.style.transform).toBe('')
  expect(slabs[0]?.hasAttribute('data-centred')).toBe(false)
})
