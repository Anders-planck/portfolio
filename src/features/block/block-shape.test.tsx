// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, expect, test } from 'vitest'

import { TEST_FACES, TEST_SLABS } from './block.fixture'
import { BlockShape } from './block-shape'

afterEach(cleanup)

test('the shape shows the four faces, numbered from 01', () => {
  render(<BlockShape faces={TEST_FACES} size="medium" tiltDeg={14} />)
  expect(
    ['Nord', 'Est', 'Sud', 'Ovest'].map((label) => screen.getByText(label)),
  ).toHaveLength(4)
  expect(
    ['01', '02', '03', '04'].map((number) => screen.getByText(number)),
  ).toHaveLength(4)
})

test('the turning element is handed to the driver through blockRef', () => {
  const blockRef = createRef<HTMLElement>()
  render(
    <BlockShape
      faces={TEST_FACES}
      size="medium"
      tiltDeg={14}
      blockRef={blockRef}
    />,
  )
  expect(blockRef.current?.textContent).toContain('Nord')
})

test('the scene picks the size and the rest tilt from the theme steps', () => {
  const blockRef = createRef<HTMLElement>()
  render(
    <BlockShape
      faces={TEST_FACES}
      size="large"
      tiltDeg={7}
      blockRef={blockRef}
    />,
  )
  expect(blockRef.current?.className).toContain('h-96')
  expect(blockRef.current?.className).toContain('-rotate-x-7')
})

test('the face opposite the front one is no tab stop, but the arrows still reach it', () => {
  render(
    <BlockShape
      faces={TEST_FACES}
      size="medium"
      tiltDeg={14}
      facePress={{
        frontFaceIndex: 0,
        onFacePress: () => undefined,
        onFaceKeyDown: () => undefined,
        cursorLabel: undefined,
      }}
    />,
  )
  expect(
    screen.getAllByRole('button').map((face) => face.getAttribute('tabindex')),
  ).toEqual([null, null, '-1', null])
})

test('a still Block has the five face slots and two caps of a driven one', () => {
  const blockRef = createRef<HTMLElement>()
  render(
    <BlockShape
      faces={TEST_FACES}
      size="medium"
      tiltDeg={14}
      blockRef={blockRef}
    />,
  )
  expect(blockRef.current?.children).toHaveLength(7)
})

test('a still Block holds the gallery slabs as pictures, without links', () => {
  render(
    <BlockShape
      faces={TEST_FACES}
      size="medium"
      tiltDeg={14}
      slabs={TEST_SLABS}
    />,
  )
  const slab = screen.getByText('Borea').closest('[aria-hidden="true"]')
  expect(slab).not.toBeNull()
  expect(screen.queryAllByRole('link', { hidden: true })).toHaveLength(0)
})
