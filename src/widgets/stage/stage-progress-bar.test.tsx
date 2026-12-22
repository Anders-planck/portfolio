// @vitest-environment happy-dom
import { act, cleanup } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { reportStageProgress } from '../../shared/stage-progress/stage-progress-store'
import { ANIMATED_FINE_POINTER, renderForReader } from './stage.fixture'
import { StageProgressBar } from './stage-progress-bar'

afterEach(() => {
  cleanup()
  reportStageProgress(undefined)
})

test('the track fills as the Stage reports progress', async () => {
  const { container, findByText } = renderForReader(
    <StageProgressBar hasHint hasSlabHint={false} />,
    ANIMATED_FINE_POINTER,
  )
  await findByText(/./u)
  act(() => {
    reportStageProgress(42)
  })
  const fill = Array.from(container.querySelectorAll('div')).find(
    (element) => element.style.width === '42%',
  )
  expect(fill).toBeDefined()
})
