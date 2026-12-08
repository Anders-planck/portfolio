// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { SceneMotionEditor } from './scene-motion-editor'

afterEach(cleanup)
runWithoutWebAnimations()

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

test('a chapter sets its stage place, its arrangement and the pacing of its turn', () => {
  const onMotionChange = vi.fn()
  render(
    <SceneMotionEditor
      motions={[{ chapterKey: 'lavori', turnDeg: 0, scale: 1 }]}
      chapterNames={{ lavori: 'Lavori' }}
      limits={HOME_EDITOR_LIMITS.scene}
      onMotionChange={onMotionChange}
    />,
  )

  fireEvent.change(screen.getByLabelText('Palco, in basso · Lavori (rem)'), {
    target: { value: '2.5' },
  })
  fireEvent.blur(screen.getByLabelText('Palco, in basso · Lavori (rem)'))
  expect(onMotionChange).toHaveBeenLastCalledWith('lavori', {
    stageOffset: { xRem: 0, yRem: 2.5 },
  })

  fireEvent.click(screen.getByRole('radio', { name: 'Galleria' }))
  expect(onMotionChange).toHaveBeenLastCalledWith('lavori', {
    arrangement: 'gallery',
  })

  fireEvent.click(screen.getByRole('radio', { name: 'Rallenta' }))
  expect(onMotionChange).toHaveBeenLastCalledWith('lavori', {
    turnEasing: 'out',
  })
})
