// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { FRONT_BLOCK_POSE } from '../../features/block/block-pose'
import { DEFAULT_BLOCK_SETTINGS } from '../../features/block/block-settings'
import type { BlockScene } from '../../features/block/use-block-drive'
import {
  ANIMATED_FINE_POINTER,
  renderForReader,
  TEST_CHAPTERS,
  TEST_FACES,
} from './stage.fixture'
import { StageScene } from './stage-scene'

afterEach(cleanup)

const SCENE: BlockScene = {
  readProgress: () => 0,
  chapters: [
    { scrollRangeStart: 0, scrollRangeEnd: 1, blockPose: FRONT_BLOCK_POSE },
  ],
  onChapterChange: vi.fn(),
}

function renderScene(scene: BlockScene | undefined, activeChapterIndex = 0) {
  return renderForReader(
    <StageScene
      chapters={TEST_CHAPTERS}
      faces={TEST_FACES}
      slabs={[]}
      blockSettings={DEFAULT_BLOCK_SETTINGS}
      activeChapterIndex={activeChapterIndex}
      arrangement={undefined}
      linear={{ scene: '', isBlockBare: false }}
      scene={scene}
      stageElementRef={createRef<HTMLElement>()}
      onGoToChapter={() => undefined}
      onGoToAdjacentChapter={() => undefined}
    />,
    ANIMATED_FINE_POINTER,
  )
}

test('the scene holds the Block, the chapter navigation and the chapter index', async () => {
  renderScene(SCENE)
  expect(await screen.findByRole('group', { name: 'Blocco' })).toBeDefined()
  expect(screen.getByRole('group', { name: 'Capitolo' })).toBeDefined()
  expect(screen.getByRole('navigation', { name: 'Capitoli' })).toBeDefined()
})

test('without a scene its Block stands still', async () => {
  renderScene(undefined)
  await screen.findByRole('group', { name: 'Capitolo' })
  expect(screen.queryByRole('group', { name: 'Blocco' })).toBeNull()
})

test('the chapter navigation stays under the Block in every chapter, the hint only at the ends', async () => {
  renderScene(SCENE, 1)
  expect(await screen.findByRole('group', { name: 'Capitolo' })).toBeDefined()
  expect(screen.queryByText(/scorri per cambiare capitolo/)).toBeNull()
  cleanup()
  renderScene(SCENE, 0)
  await screen.findByRole('group', { name: 'Capitolo' })
  expect(screen.getByText(/scorri per cambiare capitolo/)).toBeDefined()
})
