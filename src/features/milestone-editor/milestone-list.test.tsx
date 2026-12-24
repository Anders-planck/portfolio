// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import type { MilestoneRow } from '../../entities/percorso/percorso-query-options'
import { MilestoneList } from './milestone-list'

afterEach(cleanup)

const FIRST: MilestoneRow = {
  key: 'madisoft',
  title: 'Madisoft',
  startedOn: { year: 2026, month: null },
  endedOn: null,
  faceNumber: 1,
  revision: 1,
  isLive: false,
}
const SECOND: MilestoneRow = {
  key: 'a-cube',
  title: 'A-Cube',
  startedOn: { year: 2023, month: 3 },
  endedOn: { year: 2024, month: 12 },
  faceNumber: 2,
  revision: 1,
  isLive: false,
}

function renderList(props: Partial<Parameters<typeof MilestoneList>[0]> = {}) {
  const handlers = { onSelect: vi.fn(), onAdd: vi.fn() }
  render(
    <MilestoneList
      rows={[FIRST, SECOND]}
      headerRow={<li>Intestazione</li>}
      selectedKey={null}
      changedKeys={new Set()}
      canAdd
      announcement=""
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe('MilestoneList', () => {
  test('each step shows its face and is opened by its row', () => {
    const { onSelect } = renderList()

    expect(screen.getByText('Faccia 1')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: /A-Cube/ }))
    expect(onSelect).toHaveBeenCalledWith('a-cube')
  })

  test('a step whose draft differs from the site says so', () => {
    renderList({ changedKeys: new Set(['a-cube']) })

    expect(screen.getAllByRole('img', { name: /modificat/i })).toHaveLength(1)
  })

  test('adding a step is refused at the limit and says why', () => {
    const { onAdd } = renderList({ canAdd: false })

    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi tappa' }))
    expect(onAdd).not.toHaveBeenCalled()
    expect(
      screen.getByText('Hai raggiunto il numero massimo di tappe.'),
    ).toBeDefined()
  })

  test('the last move is announced and no steps says so', () => {
    renderList({ rows: [], announcement: 'A-Cube: ora sulla faccia 1' })

    expect(
      screen.getByText('A-Cube: ora sulla faccia 1').getAttribute('role'),
    ).toBe('status')
    expect(screen.getByText('Nessuna tappa: aggiungine una.')).toBeDefined()
  })
})
