// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { TranslationFieldRowProps } from './translation-field-row'
import { TranslationFieldRow } from './translation-field-row'
import type { TranslationRow } from './translations-types'

afterEach(cleanup)

const ROW: TranslationRow = {
  field: 'chapters.hero.title',
  source: 'Ciao',
  text: 'Hello',
  state: 'to-review',
}

function renderRow(overrides: Partial<TranslationFieldRowProps> = {}) {
  const props: TranslationFieldRowProps = {
    row: ROW,
    language: 'EN',
    onSaveText: vi.fn(() =>
      Promise.resolve({ kind: 'saved', savedAt: 1, revision: 2 } as const),
    ),
    onMarkReviewed: vi.fn(() => Promise.resolve({ marked: 1 })),
    ...overrides,
  }
  render(<TranslationFieldRow {...props} />)
  return props
}

const TARGET_LABEL = 'EN · Capitolo · hero · Titolo'

test('a field path is shown in the owner’s words', () => {
  renderRow()

  expect(
    screen.getByLabelText('IT · originale · Capitolo · hero · Titolo'),
  ).toBeDefined()
  expect(screen.getByLabelText(TARGET_LABEL)).toBeDefined()
})

test('a refused text says it can no longer be translated from here', async () => {
  renderRow({
    onSaveText: vi.fn(() =>
      Promise.resolve({ kind: 'refused', reason: 'no-such-field' } as const),
    ),
  })
  const field = screen.getByLabelText(TARGET_LABEL)

  fireEvent.change(field, { target: { value: 'Hi' } })
  fireEvent.blur(field)

  expect(
    await screen.findByText(/non si può più tradurre da qui/),
  ).toBeDefined()
})

test('a save that fails says it was not saved', async () => {
  renderRow({ onSaveText: vi.fn(() => Promise.reject(new Error('offline'))) })
  const field = screen.getByLabelText(TARGET_LABEL)

  fireEvent.change(field, { target: { value: 'Hi' } })
  fireEvent.blur(field)

  expect(await screen.findByText('Non salvato: riprova.')).toBeDefined()
})

test('a review that marks nothing says there was nothing to mark', async () => {
  renderRow({ onMarkReviewed: vi.fn(() => Promise.resolve({ marked: 0 })) })

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Segna come rivista: Capitolo · hero · Titolo',
    }),
  )

  expect(await screen.findByText(/Non c’è nulla da segnare/)).toBeDefined()
})

test('a text that changed elsewhere replaces what was shown', () => {
  const props = renderRow()
  const field = screen.getByLabelText(TARGET_LABEL)

  cleanup()
  const { rerender } = render(<TranslationFieldRow {...props} />)
  rerender(
    <TranslationFieldRow {...props} row={{ ...ROW, text: 'Hello there' }} />,
  )

  const shown = screen.getByLabelText(TARGET_LABEL)
  expect(shown).not.toBe(field)
  expect('value' in shown ? shown.value : '').toBe('Hello there')
})
