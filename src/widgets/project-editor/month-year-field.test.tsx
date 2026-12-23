// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { readFieldInError } from '../../entities/draft/entry-errors'
import { MonthYearField } from './month-year-field'

afterEach(cleanup)

test('the year and the month are two labelled fields', () => {
  render(
    <MonthYearField
      label="Inizio"
      value={{ year: 2025, month: 11 }}
      onChange={vi.fn()}
    />,
  )

  expect(screen.getByLabelText<HTMLInputElement>('Inizio · Anno').value).toBe(
    '2025',
  )
  expect(screen.getAllByText('novembre').length).toBeGreaterThan(0)
})

test('a typed year changes only the year', () => {
  const onChange = vi.fn()
  render(
    <MonthYearField
      label="Inizio"
      value={{ year: 2025, month: null }}
      onChange={onChange}
    />,
  )
  const year = screen.getByLabelText('Inizio · Anno')

  fireEvent.change(year, { target: { value: '2026' } })
  fireEvent.blur(year)

  expect(onChange).toHaveBeenCalledWith({ year: 2026, month: null })
})

test('a refused year is reported in error until it is corrected', () => {
  const onChange = vi.fn()
  render(
    <MonthYearField
      label="Inizio"
      value={{ year: 2025, month: null }}
      onChange={onChange}
    />,
  )
  const year = screen.getByLabelText('Inizio · Anno')

  fireEvent.change(year, { target: { value: '41x' } })
  fireEvent.blur(year)

  expect(readFieldInError()).toBe('Inizio · Anno')
  expect(onChange).not.toHaveBeenCalled()

  fireEvent.change(year, { target: { value: '2026' } })
  fireEvent.blur(year)

  expect(readFieldInError()).toBeNull()
})
