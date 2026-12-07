// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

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
