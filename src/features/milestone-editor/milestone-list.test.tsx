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
}
const SECOND: MilestoneRow = {
  key: 'a-cube',
  title: 'A-Cube',
  startedOn: { year: 2023, month: 3 },
  endedOn: { year: 2024, month: 12 },
  faceNumber: 2,
  revision: 1,
}

function renderList(props: Partial<Parameters<typeof MilestoneList>[0]> = {}) {
  const handlers = { onSelect: vi.fn(), onMove: vi.fn(), onAdd: vi.fn() }
  render(
    <MilestoneList
      rows={[FIRST, SECOND]}
      selectedKey={null}
      canAdd
      canMove
      announcement=""
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe('MilestoneList', () => {
  test('each step shows its face and is opened or moved by name', () => {
    const { onSelect, onMove } = renderList()

    expect(screen.getByText('Faccia 1')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Modifica A-Cube' }))
    expect(onSelect).toHaveBeenCalledWith('a-cube')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Scambia la faccia di Madisoft con la tappa sotto',
      }),
    )
    expect(onMove).toHaveBeenLastCalledWith(0, 1)
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Scambia la faccia di A-Cube con la tappa sopra',
      }),
    )
    expect(onMove).toHaveBeenLastCalledWith(1, -1)
  })

  test('no step moves while the open step is still saving', () => {
    const { onMove } = renderList({ canMove: false })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Scambia la faccia di Madisoft con la tappa sotto',
      }),
    )
    expect(onMove).not.toHaveBeenCalled()
  })

  test('the first step cannot move up nor the last move down', () => {
    renderList()

    const isDisabled = (name: string) =>
      screen.getByRole('button', { name }).getAttribute('aria-disabled')
    expect(isDisabled('Scambia la faccia di Madisoft con la tappa sopra')).toBe(
      'true',
    )
    expect(isDisabled('Scambia la faccia di A-Cube con la tappa sotto')).toBe(
      'true',
    )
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
