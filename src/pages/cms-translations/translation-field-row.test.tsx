// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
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
    locale: 'en',
    onSaveText: vi.fn(() =>
      Promise.resolve({ kind: 'saved', savedAt: 1, revision: 2 } as const),
    ),
    onMarkReviewed: vi.fn(() =>
      Promise.resolve({ kind: 'marked', marked: 1 } as const),
    ),
    ...overrides,
  }
  render(<TranslationFieldRow {...props} />)
  return props
}

function findTarget() {
  return within(
    screen.getByRole('region', { name: 'Capitolo · hero · Titolo' }),
  ).getByRole('textbox', { name: /^Inglese · / })
}

test('a field path is shown in the owner’s words', () => {
  renderRow()

  expect(screen.getByText('Italiano · originale')).toBeDefined()
  expect(screen.getByText('Ciao')).toBeDefined()
  expect(findTarget()).toBeDefined()
})

test('a refused text says it can no longer be translated from here', async () => {
  renderRow({
    onSaveText: vi.fn(() =>
      Promise.resolve({ kind: 'refused', reason: 'no-such-field' } as const),
    ),
  })
  const field = findTarget()

  fireEvent.change(field, { target: { value: 'Hi' } })
  fireEvent.blur(field)

  expect(
    await screen.findByText(/non si può più tradurre da qui/),
  ).toBeDefined()
})

test('each text says its own language', () => {
  renderRow()

  expect(screen.getByText('Ciao').closest('[lang]')?.getAttribute('lang')).toBe(
    'it',
  )
  expect(findTarget().getAttribute('lang')).toBe('en')
})

test('a text that is too long says so', async () => {
  renderRow({
    onSaveText: vi.fn(() =>
      Promise.resolve({ kind: 'refused', reason: 'too-long' } as const),
    ),
  })
  const field = findTarget()

  fireEvent.change(field, { target: { value: 'Hi' } })
  fireEvent.blur(field)
  expect(await screen.findByText(/troppo lungo/)).toBeDefined()
})

test('a save that fails says it was not saved', async () => {
  renderRow({ onSaveText: vi.fn(() => Promise.reject(new Error('offline'))) })
  const field = findTarget()

  fireEvent.change(field, { target: { value: 'Hi' } })
  fireEvent.blur(field)

  expect(await screen.findByText('Non salvato: riprova.')).toBeDefined()
})

test('a review of a draft that moved on says to try again', async () => {
  renderRow({
    onMarkReviewed: vi.fn(() => Promise.resolve({ kind: 'stale' } as const)),
  })

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Segna come rivista: Capitolo · hero · Titolo',
    }),
  )

  expect(
    await screen.findByText(/Il contenuto è cambiato altrove/),
  ).toBeDefined()
})

test('a review that marks nothing says there was nothing to mark', async () => {
  renderRow({
    onMarkReviewed: vi.fn(() =>
      Promise.resolve({ kind: 'marked', marked: 0 } as const),
    ),
  })

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Segna come rivista: Capitolo · hero · Titolo',
    }),
  )

  expect(await screen.findByText(/Non c’è nulla da segnare/)).toBeDefined()
})

test('a text that changed elsewhere replaces what was shown', () => {
  const props = renderRow()
  const field = findTarget()

  cleanup()
  const { rerender } = render(<TranslationFieldRow {...props} />)
  rerender(
    <TranslationFieldRow {...props} row={{ ...ROW, text: 'Hello there' }} />,
  )

  const shown = findTarget()
  expect(shown).not.toBe(field)
  expect('value' in shown ? shown.value : '').toBe('Hello there')
})

test('the assistant of the field sits under it; a text it applies is saved', () => {
  const onSaveText = vi.fn(() =>
    Promise.resolve({ kind: 'saved', savedAt: 1, revision: 2 } as const),
  )
  renderRow({
    onSaveText,
    renderAssistant: ({ field, currentText, onApply }) => (
      <button
        type="button"
        onClick={() => {
          onApply('Hi')
        }}
      >
        {`assistente ${field} (${currentText})`}
      </button>
    ),
  })

  fireEvent.click(
    screen.getByRole('button', {
      name: 'assistente chapters.hero.title (Hello)',
    }),
  )

  expect(onSaveText).toHaveBeenCalledWith('chapters.hero.title', 'Hi')
  expect(findTarget()).toHaveProperty('value', 'Hi')
})

test('a text typed and never left is saved when the field goes away', () => {
  const onSaveText = vi.fn(() =>
    Promise.resolve({ kind: 'saved', savedAt: 1, revision: 2 } as const),
  )
  renderRow({ onSaveText })
  fireEvent.change(findTarget(), { target: { value: 'Hi' } })

  cleanup()

  expect(onSaveText).toHaveBeenCalledWith('chapters.hero.title', 'Hi')
  expect(onSaveText).toHaveBeenCalledTimes(1)
})

test('the assistant of a reviewed text waits until the owner is in it', () => {
  const asked: boolean[] = []
  renderRow({
    row: {
      field: 'title',
      source: 'Titolo',
      text: 'Title',
      state: 'reviewed',
    },
    renderAssistant: ({ isQuiet }) => {
      asked.push(isQuiet)
      return null
    },
  })
  expect(asked.at(-1)).toBe(true)

  fireEvent.focus(screen.getByRole('textbox'))

  expect(asked.at(-1)).toBe(false)
})
