// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { CursorLabels, type HeldLabels } from './cursor-labels'

afterEach(cleanup)

const MOTION = createAppearance().motion

function renderLabels(onChange = vi.fn()) {
  render(
    <CursorLabels
      motion={MOTION}
      limits={APPEARANCE_LIMITS}
      labelHold={{ held: {}, onHeldChange: vi.fn() }}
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

test('a word past the limit is held whole and marked, never stored', () => {
  const onChange = vi.fn()
  function Holding() {
    const [held, setHeld] = useState<HeldLabels>({})
    return (
      <CursorLabels
        motion={MOTION}
        limits={APPEARANCE_LIMITS}
        labelHold={{
          held,
          onHeldChange: (place, word) => {
            setHeld({ ...held, [place]: word ?? undefined })
          },
        }}
        onChange={onChange}
      />
    )
  }
  render(<Holding />)
  const note = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Scritta su Righe delle note',
  })

  fireEvent.change(note, { target: { value: 'Leggi la nota intera' } })

  expect(note.value).toBe('Leggi la nota intera')
  expect(note.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('20 di 16 caratteri: accorcia di 4.')).toBeDefined()
  expect(onChange).not.toHaveBeenCalled()

  fireEvent.change(note, { target: { value: 'Leggi la nota' } })

  expect(note.getAttribute('aria-invalid')).not.toBe('true')
  expect(screen.queryByText(/accorcia di/)).toBeNull()
  expect(onChange).toHaveBeenCalledWith({
    slab: '',
    note: 'Leggi la nota',
    block: '',
  })
})
