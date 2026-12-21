// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { TEST_FACES } from './block.fixture'
import { GallerySlab, StillFace } from './block-face-view'

afterEach(cleanup)

const [NORTH] = TEST_FACES

function renderFace(faceIndex: number, onFacePress = vi.fn()) {
  render(
    <StillFace
      face={NORTH}
      faceIndex={faceIndex}
      faceClasses=""
      facePress={{
        frontFaceIndex: 0,
        onFacePress,
        onFaceKeyDown: vi.fn(),
        cursorLabel: 'Trascina',
      }}
    />,
  )
  return onFacePress
}

test('a face that can be pressed is a button, current while at the front', () => {
  const onFacePress = renderFace(0)
  const face = screen.getByRole('button', { name: /Nord/ })
  expect(face.getAttribute('aria-current')).toBe('true')
  expect(face.getAttribute('data-cursor')).toBe('Trascina')
  fireEvent.click(face)
  expect(onFacePress).toHaveBeenCalledWith(0)
})

test('the face behind the Block is no tab stop', () => {
  renderFace(2)
  expect(screen.getByRole('button').getAttribute('tabindex')).toBe('-1')
})

test('a gallery slab links to its project and says when the pointer is on it', () => {
  const onSlabHover = vi.fn()
  render(
    <GallerySlab
      slab={{
        key: 'sdk',
        title: 'SDK e-receipts',
        line: 'Open source',
        year: 2025,
        href: '/lavori/sdk',
        colorToken: 'blue',
      }}
      slabIndex={1}
      onSlabHover={onSlabHover}
      openLabel="Apri"
    />,
  )
  const link = screen.getByRole('link', { name: 'SDK e-receipts' })
  expect(link.getAttribute('href')).toBe('/lavori/sdk')
  expect(screen.getByText('2025')).toBeDefined()
  fireEvent.pointerEnter(link)
  fireEvent.pointerLeave(link)
  expect(onSlabHover.mock.calls).toEqual([[1], [undefined]])
})
