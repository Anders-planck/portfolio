// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ScheduleField } from './schedule-field'

afterEach(() => {
  cleanup()
})

test('the field has a name and its error is tied to it', () => {
  const onChange = vi.fn()
  render(
    <ScheduleField
      label="Programma per"
      value=""
      onChange={onChange}
      min="2027-01-01T00:00"
      errorMessage="Scegli una data futura."
    />,
  )
  const field = screen.getByLabelText('Programma per')

  expect(field.getAttribute('min')).toBe('2027-01-01T00:00')
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(
    document.getElementById(field.getAttribute('aria-describedby') ?? '')
      ?.textContent,
  ).toContain('Scegli una data futura.')
  fireEvent.change(field, { target: { value: '2027-02-01T10:00' } })
  expect(onChange).toHaveBeenCalledWith('2027-02-01T10:00')
})
