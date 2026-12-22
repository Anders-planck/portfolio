// @vitest-environment happy-dom
import { Stack } from '@astryxdesign/core/Stack'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { createRef, type ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { Block } from './block'
import { TEST_FACES, waitForFrames } from './block.fixture'
import { FRONT_BLOCK_POSE } from './block-pose'
import { DEFAULT_BLOCK_SETTINGS } from './block-settings'
import type { BlockScene } from './use-block-drive'

afterEach(cleanup)

const FACING_FRONT: BlockScene = {
  readProgress: () => 0,
  chapters: [
    { scrollRangeStart: 0, scrollRangeEnd: 1, blockPose: FRONT_BLOCK_POSE },
  ],
  onChapterChange: vi.fn(),
}

const stageRef = createRef<HTMLElement>()

/** The element that carries the Block, which the drive moves as a whole. */
function StageHost({ children }: { children: ReactNode }) {
  return (
    <Stack as="section" ref={stageRef}>
      {children}
    </Stack>
  )
}

/** Renders a Block that scroll holds facing front; returns its face buttons. */
async function renderDrivenBlock(settings = DEFAULT_BLOCK_SETTINGS) {
  renderAtPath(
    <StageHost>
      <Block
        faces={TEST_FACES}
        scene={FACING_FRONT}
        stageRef={stageRef}
        settings={settings}
      />
    </StageHost>,
    '/',
  )
  const block = await screen.findByRole('group', { name: 'Blocco' })
  return { block, faces: within(block).getAllByRole('button') }
}

function faceAt(faces: HTMLElement[], faceIndex: number) {
  const face = faces[faceIndex]
  if (face === undefined) {
    throw new Error(`No face ${String(faceIndex)}`)
  }
  return face
}

/** The label of the face marked as the one at the front. */
function readFrontFace(faces: HTMLElement[]) {
  return faces.find((face) => face.getAttribute('aria-current') === 'true')
    ?.textContent
}

test('without a scroll pose the Block is a still, decorative picture', async () => {
  const { container } = renderAtPath(
    <Block faces={TEST_FACES} stageRef={stageRef} />,
    '/',
  )
  await screen.findByText('Nord')
  expect(screen.queryByRole('group')).toBeNull()
  expect(screen.queryByRole('button')).toBeNull()
  expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
})

test('a driven Block is a group of four face buttons, the first at the front', async () => {
  const { block, faces } = await renderDrivenBlock()
  expect(faces).toHaveLength(4)
  expect(readFrontFace(faces)).toContain('Nord')
  expect(block.getAttribute('data-cursor')).toBe('Trascina')
})

test('pressing a face brings it to the front', async () => {
  const { faces } = await renderDrivenBlock()

  fireEvent.click(faceAt(faces, 2))
  await act(waitForFrames)
  expect(readFrontFace(faces)).toContain('Sud')
})

test('the arrow keys on a face bring the next and previous faces to the front', async () => {
  const { faces } = await renderDrivenBlock()
  const first = faceAt(faces, 0)

  fireEvent.keyDown(first, { key: 'ArrowRight' })
  await act(waitForFrames)
  expect(readFrontFace(faces)).toContain('Est')

  fireEvent.keyDown(first, { key: 'ArrowLeft' })
  fireEvent.keyDown(first, { key: 'ArrowLeft' })
  await act(waitForFrames)
  expect(readFrontFace(faces)).toContain('Ovest')
})

test('Home and End bring the first and last faces to the front', async () => {
  const { faces } = await renderDrivenBlock()
  const first = faceAt(faces, 0)

  fireEvent.keyDown(first, { key: 'End' })
  await act(waitForFrames)
  expect(readFrontFace(faces)).toContain('Ovest')
  fireEvent.keyDown(first, { key: 'Home' })
  await act(waitForFrames)
  expect(readFrontFace(faces)).toContain('Nord')
})

test('keys with a modifier and Up/Down are left to the browser', async () => {
  const { faces } = await renderDrivenBlock()
  const first = faceAt(faces, 0)

  const shortcuts = [
    { key: 'ArrowRight', shiftKey: true },
    { key: 'ArrowLeft', altKey: true },
    { key: 'ArrowRight', ctrlKey: true },
    { key: 'ArrowLeft', metaKey: true },
    { key: 'ArrowDown' },
  ]
  const handled = shortcuts.map(
    (shortcut) => !fireEvent.keyDown(first, shortcut),
  )
  await act(waitForFrames)
  expect(handled).toEqual([false, false, false, false, false])
  expect(readFrontFace(faces)).toContain('Nord')
})

test('with drag turned off the Block offers no drag cursor', async () => {
  const { block } = await renderDrivenBlock({
    ...DEFAULT_BLOCK_SETTINGS,
    drag: { isEnabled: false, pitchLimitDeg: 20 },
  })
  expect(block.hasAttribute('data-cursor')).toBe(false)
})

test('while the Block is open in layers, no hint tells of its faces', async () => {
  renderAtPath(
    <StageHost>
      <Block
        faces={TEST_FACES}
        scene={{
          ...FACING_FRONT,
          chapters: [
            {
              scrollRangeStart: 0,
              scrollRangeEnd: 1,
              blockPose: { ...FRONT_BLOCK_POSE, arrangement: 'layers' },
            },
          ],
        }}
        layers={{ items: [], activeIndex: undefined, onPoint: vi.fn() }}
        stageRef={stageRef}
      />
    </StageHost>,
    '/',
  )
  const block = await screen.findByRole('group', { name: 'Blocco' })
  await act(waitForFrames)

  expect(block.getAttribute('aria-describedby')).toBeNull()
  expect(screen.queryByText(/frecce sinistra e destra/)).toBeNull()
})
