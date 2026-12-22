// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { waitForFrames } from './block.fixture'
import { FRONT_BLOCK_POSE } from './block-pose'
import { DEFAULT_BLOCK_SETTINGS } from './block-settings'
import { driveBlock } from './drive-block'
import type { PosedChapter } from './to-scene-frame'

let dragArea: HTMLElement
let block: HTMLElement
let stage: HTMLElement
let face: HTMLElement
let progress: number

const CHAPTERS: PosedChapter[] = [
  {
    scrollRangeStart: 0,
    scrollRangeEnd: 0.5,
    blockPose: { ...FRONT_BLOCK_POSE, turnDeg: 100 },
  },
  {
    scrollRangeStart: 0.5,
    scrollRangeEnd: 1,
    blockPose: {
      ...FRONT_BLOCK_POSE,
      yawDeg: 100,
      scale: 0.5,
      stageOffset: { xRem: 22, yRem: 0 },
    },
  },
]

beforeEach(() => {
  dragArea = document.createElement('div')
  block = document.createElement('div')
  stage = document.createElement('div')
  face = document.createElement('div')
  dragArea.append(block)
  document.body.append(stage, dragArea)
  progress = 0
})

afterEach(() => {
  dragArea.remove()
  stage.remove()
})

function startDrive() {
  const onFrontFaceChange = vi.fn()
  const onChapterChange = vi.fn()
  const onProgressPercent = vi.fn()
  const drive = driveBlock(
    {
      dragArea,
      block,
      stage,
      readFaces: () => [face],
      readCaps: () => [],
      readStack: () => null,
      readLayers: () => [],
    },
    {
      readProgress: () => progress,
      readChapters: () => CHAPTERS,
      readSettings: () => DEFAULT_BLOCK_SETTINGS,
      onFrontFaceChange,
      onChapterChange,
      onProgressPercent,
    },
  )
  return { drive, onFrontFaceChange, onChapterChange, onProgressPercent }
}

test('scrolling writes the stage, the block and the faces straight to the elements', async () => {
  const { drive } = startDrive()
  await waitForFrames()
  expect(stage.style.transform).toBe('translate(0rem, 0rem)')
  expect(block.style.transform).toBe('rotateX(-14deg) rotateY(20deg) scale(1)')
  expect(face.style.transform).toContain('rotateY(0deg) translateZ(6rem)')

  progress = 0.75
  window.dispatchEvent(new Event('scroll'))
  await waitForFrames()
  expect(stage.style.transform).toBe('translate(22rem, 0rem)')
  expect(block.style.transform).toBe(
    'rotateX(-14deg) rotateY(120deg) scale(0.5)',
  )
  drive.stop()
})

test('the chapter, the progress and the front face are reported only when they change', async () => {
  const { drive, onChapterChange, onProgressPercent, onFrontFaceChange } =
    startDrive()
  await waitForFrames()
  progress = 0.25
  window.dispatchEvent(new Event('scroll'))
  await waitForFrames()
  expect(onChapterChange.mock.calls).toEqual([[0]])
  expect(onProgressPercent.mock.calls).toEqual([[0], [25]])
  expect(onFrontFaceChange.mock.calls).toEqual([[0], [3]])

  progress = 0.75
  window.dispatchEvent(new Event('scroll'))
  await waitForFrames()
  expect(onChapterChange.mock.calls).toEqual([[0], [1]])

  drive.turnByFaces(1)
  await waitForFrames()
  expect(onFrontFaceChange.mock.calls.at(-1)).not.toEqual([3])
  drive.stop()
})

test('stopping leaves the parts at their rest and stops listening', async () => {
  const { drive } = startDrive()
  await waitForFrames()
  drive.stop()
  expect(block.style.transform).toBe('')
  expect(stage.style.transform).toBe('')
  expect(face.style.transform).toBe('')
  window.dispatchEvent(new Event('scroll'))
  await waitForFrames()
  expect(block.style.transform).toBe('')
})
