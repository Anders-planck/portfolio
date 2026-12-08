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
      onChange={onChange}
    />,
  )
  return onChange
}

test('editing a value hands back the list with that stat changed', () => {
  const onChange = renderStats()

  const [firstValue] = screen.getAllByLabelText(/^Valore/)
  if (firstValue === undefined) {
    throw new Error('no value input')
  }
  fireEvent.change(firstValue, { target: { value: '{{m:sdk-commits}}' } })

  expect(onChange).toHaveBeenCalledWith([
    { ...DOWNLOADS, value: '{{m:sdk-commits}}' },
    DEGREES,
  ])
})

test('stats move by button and the ends cannot move past themselves', () => {
  const onChange = renderStats()

  fireEvent.click(screen.getByRole('button', { name: 'Sposta giù Download' }))
  expect(onChange).toHaveBeenLastCalledWith([DEGREES, DOWNLOADS])

  const isDisabled = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-disabled')
  expect(isDisabled('Sposta su Download')).toBe('true')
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
