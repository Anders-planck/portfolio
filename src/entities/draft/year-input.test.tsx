// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { YearInput } from './year-input'

afterEach(cleanup)

const RANGE = { min: 1990, max: 2099 }

function renderYear(
  props: { heldYear?: number | null; error?: string | null } = {},
) {
  const onYearChange = vi.fn()
  const onYearHold = vi.fn()
  render(
    <YearInput
      label="Anno"
      year={2023}
      range={RANGE}
      heldYear={props.heldYear ?? null}
      error={props.error ?? null}
      onYearChange={onYearChange}
      onYearHold={onYearHold}
    />,
  )
  return { onYearChange, onYearHold, input: screen.getByLabelText('Anno') }
}

test('a year in range is handed back, and any hold let go', () => {
  const { onYearChange, onYearHold, input } = renderYear()

  fireEvent.change(input, { target: { value: '2024' } })
  fireEvent.blur(input)

  expect(onYearChange).toHaveBeenCalledWith(2024)
  expect(onYearHold).toHaveBeenLastCalledWith(null)
})

test('a year out of range is held, not handed back', () => {
  const { onYearChange, onYearHold, input } = renderYear()

  fireEvent.change(input, { target: { value: '1800' } })
  fireEvent.blur(input)

  expect(onYearHold).toHaveBeenLastCalledWith(1800)
  expect(onYearChange).not.toHaveBeenCalled()
})

test('a held year stays in the field, marked with the range', () => {
  const { input } = renderYear({ heldYear: 2100 })

  expect((input as HTMLInputElement).value).toBe('2100')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText('Scrivi un anno da 1990 a 2099.')).not.toEqual([])
})

test('an error on the saved year is said under it, in red', () => {
  const { input } = renderYear({ error: 'È prima dell’inizio, marzo 2023.' })

  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('È prima dell’inizio, marzo 2023.')).toBeDefined()
})
