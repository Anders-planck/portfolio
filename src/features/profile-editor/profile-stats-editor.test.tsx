// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ProfileStatsEditor } from './profile-stats-editor'

afterEach(cleanup)

const DOWNLOADS = { label: 'Download', value: '{{m:sdk-downloads}}' }
const DEGREES = { label: 'Lauree', value: 'Ferrara' }

function renderStats(stats = [DOWNLOADS, DEGREES], maxStats = 4) {
  const onChange = vi.fn()
  render(
    <ProfileStatsEditor
      stats={stats}
      maxStats={maxStats}
      metricDisplays={{ 'sdk-downloads': '9.987' }}
      onChange={onChange}
    />,
  )
  return onChange
}

/** A stat's fields and moves are under the list, for the row chosen. */
function openStat(label: string) {
  fireEvent.click(screen.getByText(label))
}

test('a row reads what its metric reads today', () => {
  renderStats()

  expect(screen.getByText('9.987')).toBeDefined()
})

test('editing a value hands back the list with that stat changed', () => {
  const onChange = renderStats()

  openStat('Download')
  fireEvent.change(screen.getByLabelText(/^Valore/), {
    target: { value: '{{m:sdk-commits}}' },
  })

  expect(onChange).toHaveBeenCalledWith([
    { ...DOWNLOADS, value: '{{m:sdk-commits}}' },
    DEGREES,
  ])
})

test('stats move by button and the ends cannot move past themselves', () => {
  const onChange = renderStats()

  openStat('Download')
  fireEvent.click(screen.getByRole('button', { name: 'Sposta giù Download' }))
  expect(onChange).toHaveBeenLastCalledWith([DEGREES, DOWNLOADS])
  // The list given to the editor has not moved: open the first stat again.
  openStat('Download')

  const isDisabled = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-disabled')
  expect(isDisabled('Sposta su Download')).toBe('true')
  openStat('Lauree')
  expect(isDisabled('Sposta giù Lauree')).toBe('true')
})

test('stats are added empty until the header is full, and removed by name', () => {
  const onChange = renderStats([DOWNLOADS, DEGREES], 3)

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi numero' }))
  expect(onChange).toHaveBeenLastCalledWith([
    DOWNLOADS,
    DEGREES,
    { label: '', value: '' },
  ])

  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi Lauree' }))
  expect(onChange).toHaveBeenLastCalledWith([DOWNLOADS])
})

test('a full header refuses one more stat', () => {
  renderStats([DOWNLOADS, DEGREES], 2)

  expect(
    screen
      .getByRole('button', { name: 'Aggiungi numero' })
      .getAttribute('aria-disabled'),
  ).toBe('true')
})
