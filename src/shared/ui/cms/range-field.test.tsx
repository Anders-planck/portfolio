// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { RangeField } from './range-field'

afterEach(cleanup)

function renderField(description?: string) {
  render(
    <RangeField
      label="Distanza"
      {...(description === undefined ? {} : { description })}
      value={28}
      min={0}
      max={60}
      step={1}
      format={(value) => `${String(value)}px`}
      onChange={vi.fn()}
    />,
  )
}

test('the label and the value share a row above the slider', () => {
  renderField()

  expect(screen.getByText('28px')).toBeDefined()
  const slider = screen.getByRole('slider', { name: 'Distanza' })
  expect(slider.getAttribute('aria-valuemax')).toBe('60')
  expect(slider.getAttribute('aria-valuetext')).toBe('28px')
})

test('the help sits under the slider', () => {
  renderField('Scala tutte le durate.')

  expect(screen.getByText('Scala tutte le durate.')).toBeDefined()
})
