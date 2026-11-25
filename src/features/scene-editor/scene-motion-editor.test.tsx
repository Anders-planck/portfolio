// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { SceneMotionEditor } from './scene-motion-editor'

afterEach(cleanup)

test('each chapter row is named as in Pagine e capitoli, or by its anchor', () => {
  render(
    <SceneMotionEditor
      motions={[
        { chapterKey: 'hero', turnDeg: 120, scale: 1 },
        { chapterKey: 'nuovo', turnDeg: 0, scale: 0.5 },
      ]}
      chapterNames={{ hero: 'Hero' }}
      limits={HOME_EDITOR_LIMITS.scene}
      onMotionChange={vi.fn()}
    />,
  )

  expect(
    screen.getByLabelText<HTMLInputElement>('Rotazione · Hero (°)').value,
  ).toBe('120')
  expect(screen.getByLabelText('Scala · nuovo')).toBeDefined()
})
