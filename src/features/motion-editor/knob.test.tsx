// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { Knob } from './knob'

afterEach(cleanup)

test('a knob shows its label and its value in the unit it formats', () => {
  render(
    <Knob
      label="Distanza"
      value={28}
      range={{ min: 0, max: 60 }}
      step={1}
      format={(value) => `${String(value)}px`}
      onChange={vi.fn()}
    />,
  )

  expect(screen.getByRole('slider', { name: 'Distanza' })).toBeDefined()
  expect(screen.getByText('28px')).toBeDefined()
  expect(screen.getByRole('slider').getAttribute('aria-valuemax')).toBe('60')
})
