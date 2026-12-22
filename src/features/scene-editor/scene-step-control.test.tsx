// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { StepControl } from './scene-step-control'

afterEach(cleanup)
runWithoutWebAnimations()

test('the steps are offered under their label, and a choice comes back as its value', () => {
  const onChange = vi.fn()
  render(
    <StepControl
      label="Inclinazione"
      steps={[0, 7, 14]}
      value={14}
      toStepLabel={(step) => `${String(step)}°`}
      onChange={onChange}
    />,
  )

  expect(screen.getByText('Inclinazione')).toBeDefined()
  fireEvent.click(screen.getByRole('radio', { name: '7°' }))
  expect(onChange).toHaveBeenCalledWith(7)
})
