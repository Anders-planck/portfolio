// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { readFieldInError } from '../../entities/draft/entry-errors'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { MilestonePeriodFields } from './milestone-period-fields'

afterEach(cleanup)

const LIMITS: Pick<PercorsoEditorLimits, 'year'> = {
  year: { min: 1990, max: 2099 },
}

function renderPeriod(endedOn: { year: number; month: number | null } | null) {
  const onChange = vi.fn()
  render(
    <MilestonePeriodFields
      milestoneKey="madisoft"
      startedOn={{ year: 2023, month: 3 }}
      endedOn={endedOn}
      limits={LIMITS}
      onChange={onChange}
    />,
  )
  return onChange
}

test('a step still going on has no end date to fill', () => {
  renderPeriod(null)

  expect(screen.getByLabelText('Anno di inizio')).toBeDefined()
  expect(screen.queryByLabelText('Anno di fine')).toBeNull()
})

test('turning off "in corso" ends the step where it began, both dates handed back together', () => {
  const onChange = renderPeriod(null)

  fireEvent.click(screen.getByRole('switch', { name: 'In corso' }))

  expect(onChange).toHaveBeenCalledWith({
    startedOn: { year: 2023, month: 3 },
    endedOn: { year: 2023, month: 3 },
  })
})

test('turning "in corso" on drops the end date', () => {
  const onChange = renderPeriod({ year: 2024, month: 12 })

  expect(screen.getByLabelText('Anno di fine')).toBeDefined()
  fireEvent.click(screen.getByRole('switch', { name: 'In corso' }))

  expect(onChange).toHaveBeenCalledWith({
    startedOn: { year: 2023, month: 3 },
    endedOn: null,
  })
})

test('a refused year of a step is reported until the field goes', () => {
  renderPeriod(null)
  const year = screen.getByLabelText('Anno di inizio')

  fireEvent.change(year, { target: { value: '41x' } })
  fireEvent.blur(year)

  expect(readFieldInError()).toBe('Anno di inizio')
  cleanup()
  expect(readFieldInError()).toBeNull()
})

test.each([
  ['Anno di inizio', '1800'],
  ['Anno di inizio', '2100'],
  ['Anno di fine', '1800'],
  ['Anno di fine', '2100'],
])(
  'a year out of range typed in %s stays there, said as the Scheda says it, and is not handed back',
  (label, typed) => {
    const onChange = renderPeriod({ year: 2024, month: 12 })
    const year = screen.getByLabelText(label)

    fireEvent.change(year, { target: { value: typed } })
    fireEvent.blur(year)

    expect((year as HTMLInputElement).value).toBe(typed)
    expect(year.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getAllByText('Scrivi un anno da 1990 a 2099.')).not.toEqual(
      [],
    )
    expect(onChange).not.toHaveBeenCalled()
    // The status says the step is not saved (decisioni 4g).
    expect(readFieldInError()).toBe(label)
  },
)

test('an end before the start stays in its field, says the start under it, and is not handed back', () => {
  const onChange = renderPeriod({ year: 2024, month: 12 })
  const endYear = screen.getByLabelText('Anno di fine')

  fireEvent.change(endYear, { target: { value: '2019' } })
  fireEvent.blur(endYear)

  expect((endYear as HTMLInputElement).value).toBe('2019')
  expect(endYear.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('È prima dell’inizio, marzo 2023.')).toBeDefined()
  expect(onChange).not.toHaveBeenCalled()
  expect(readFieldInError()).toBe('Anno di fine')
})

test('an end put back after the start is handed back with the start', () => {
  const onChange = renderPeriod({ year: 2024, month: 12 })
  const endYear = screen.getByLabelText('Anno di fine')

  fireEvent.change(endYear, { target: { value: '2019' } })
  fireEvent.blur(endYear)
  fireEvent.change(endYear, { target: { value: '2025' } })
  fireEvent.blur(endYear)

  expect(onChange).toHaveBeenLastCalledWith({
    startedOn: { year: 2023, month: 3 },
    endedOn: { year: 2025, month: 12 },
  })
  expect(screen.queryByText('È prima dell’inizio, marzo 2023.')).toBeNull()
})

test("an end in the start's year with no month is the whole year: it is handed back", () => {
  const onChange = vi.fn()
  render(
    <MilestonePeriodFields
      milestoneKey="madisoft"
      startedOn={{ year: 2025, month: 8 }}
      endedOn={{ year: 2025, month: 12 }}
      limits={LIMITS}
      onChange={onChange}
    />,
  )

  const endMonth = screen.getByRole('combobox', { name: 'Mese di fine' })
  fireEvent.click(endMonth)
  const options = screen.getByRole('listbox', {
    name: 'Mese di fine',
  })
  fireEvent.click(within(options).getByRole('option', { name: 'Solo l’anno' }))

  expect(onChange).toHaveBeenLastCalledWith({
    startedOn: { year: 2025, month: 8 },
    endedOn: { year: 2025, month: null },
  })
  expect(screen.queryByText('È prima dell’inizio, agosto 2025.')).toBeNull()
})
