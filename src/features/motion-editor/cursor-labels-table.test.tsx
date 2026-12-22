// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { CursorLabelsTable } from './cursor-labels-table'

afterEach(cleanup)

const MOTION = createAppearance().motion

function renderTable(onChange = vi.fn()) {
  render(
    <CursorLabelsTable
      motion={MOTION}
      limits={APPEARANCE_LIMITS}
      onChange={onChange}
    />,
  )
  return onChange
}

test('the places that say a word have an input, the others a dash', () => {
  renderTable()

  expect(screen.getAllByRole('textbox')).toHaveLength(3)
  expect(screen.getAllByText('—')).toHaveLength(2)
  expect(screen.getByText('32px (anello)')).toBeDefined()
  // Over a slab the ring is 8px larger than over the other labels.
  expect(screen.getByText('92px')).toBeDefined()
  expect(screen.getAllByText('84px')).toHaveLength(2)
})

test('a place with no word of its own shows the site word', () => {
  renderTable()

  expect(
    screen
      .getAllByRole('textbox')
      .map((input) => (input as HTMLInputElement).value),
  ).toEqual(['Apri', 'Leggi', 'Trascina'])
})

test('typing the site word back keeps the translated word', () => {
  const onChange = renderTable()
  const block = screen.getByRole('textbox', { name: 'Etichetta · Blocco 3D' })

  fireEvent.change(block, { target: { value: '' } })
  expect((block as HTMLInputElement).value).toBe('')
  fireEvent.change(block, { target: { value: 'Trascina' } })

  expect(onChange).toHaveBeenLastCalledWith({ slab: '', note: '', block: '' })
})

test('typing a word for a place hands the labels on with that one changed', () => {
  const onChange = renderTable()

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Etichetta · Righe delle note' }),
    { target: { value: 'Guarda' } },
  )

  expect(onChange).toHaveBeenCalledWith({
    slab: '',
    note: 'Guarda',
    block: '',
  })
})

test('a word longer than the ring holds is cut at the limit', () => {
  const onChange = renderTable()

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Etichetta · Blocco 3D' }),
    { target: { value: 'x'.repeat(30) } },
  )

  expect(onChange).toHaveBeenCalledWith({
    slab: '',
    note: '',
    block: 'x'.repeat(16),
  })
})
