// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { CursorLabels } from './cursor-labels'

afterEach(cleanup)

const MOTION = createAppearance().motion

function renderLabels(onChange = vi.fn()) {
  render(
    <CursorLabels
      motion={MOTION}
      limits={APPEARANCE_LIMITS}
      onChange={onChange}
    />,
  )
  return onChange
}

test('the places that say a word have an input, the others only the ring', () => {
  renderLabels()

  expect(screen.getAllByRole('textbox')).toHaveLength(3)
  expect(screen.getByText('solo anello · 32 px')).toBeDefined()
  expect(screen.getByText('solo anello · 56 px')).toBeDefined()
  // Over a slab the ring is 8px larger than over the other labels.
  expect(screen.getByText('92 px')).toBeDefined()
  expect(screen.getAllByText('84 px')).toHaveLength(2)
})

test('a place with no word of its own shows the site word', () => {
  renderLabels()

  expect(
    screen
      .getAllByRole('textbox')
      .map((input) => (input as HTMLInputElement).value),
  ).toEqual(['Apri', 'Leggi', 'Trascina'])
})

test('typing the site word back keeps the translated word', () => {
  const onChange = renderLabels()
  const block = screen.getByRole('textbox', { name: 'Scritta su Blocco 3D' })

  fireEvent.change(block, { target: { value: '' } })
  expect((block as HTMLInputElement).value).toBe('')
  fireEvent.change(block, { target: { value: 'Trascina' } })

  expect(onChange).toHaveBeenLastCalledWith({ slab: '', note: '', block: '' })
})

test('typing a word for a place hands the labels on with that one changed', () => {
  const onChange = renderLabels()

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Scritta su Righe delle note' }),
    { target: { value: 'Guarda' } },
  )

  expect(onChange).toHaveBeenCalledWith({
    slab: '',
    note: 'Guarda',
    block: '',
  })
})

test('a word longer than the ring holds is cut at the limit', () => {
  const onChange = renderLabels()

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Scritta su Blocco 3D' }),
    { target: { value: 'x'.repeat(30) } },
  )

  expect(onChange).toHaveBeenCalledWith({
    slab: '',
    note: '',
    block: 'x'.repeat(16),
  })
})
