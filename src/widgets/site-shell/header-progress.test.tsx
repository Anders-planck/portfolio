// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { reportStageProgress } from '../../shared/stage-progress/stage-progress-store'
import { HeaderProgress } from './header-progress'

afterEach(() => {
  cleanup()
  reportStageProgress(undefined)
})

// The server renders it too: CSS shows it only on a page with a Stage, so the
// header does not move over for it once the scripts run.
test('the counter stands at zero before a Stage moves', () => {
  const { container } = render(<HeaderProgress />)
  expect(container.textContent).toBe('000 / 100')
})

test('the counter shows the percent as three digits once a Stage moves', () => {
  const { container } = render(<HeaderProgress />)
  act(() => {
    reportStageProgress(7)
  })
  expect(container.textContent).toBe('007 / 100')
  act(() => {
    reportStageProgress(100)
  })
  expect(container.textContent).toBe('100 / 100')
})

test('the counter goes back to zero when the Stage leaves', () => {
  const { container } = render(<HeaderProgress />)
  act(() => {
    reportStageProgress(50)
    reportStageProgress(undefined)
  })
  expect(container.textContent).toBe('000 / 100')
})
