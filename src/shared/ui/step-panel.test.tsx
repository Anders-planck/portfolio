// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { StepPanel } from './step-panel'

afterEach(cleanup)

test('the panel is named after its section and steps to its neighbours', () => {
  const openPrevious = vi.fn()
  const openNext = vi.fn()
  render(
    <StepPanel
      itemKey="works"
      title="Lavori"
      description="Capitolo 02 della home"
      previous={{ name: 'Discipline', open: openPrevious }}
      next={{ name: 'AI', open: openNext }}
      onClose={vi.fn()}
    >
      <p>Campi</p>
    </StepPanel>,
  )

  expect(screen.getByRole('complementary', { name: 'Lavori' })).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Discipline' }))
  fireEvent.click(screen.getByRole('button', { name: 'AI' }))
  expect(openPrevious).toHaveBeenCalledOnce()
  expect(openNext).toHaveBeenCalledOnce()
})
