// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { TranslationEditorProps } from './translation-editor'
import { TranslationEditor } from './translation-editor'
import { ROWS } from './translations.fixture'

afterEach(cleanup)

function renderEditor(overrides: Partial<TranslationEditorProps> = {}) {
  const props: TranslationEditorProps = {
    title: 'Progetto · Bussola · EN',
    locale: 'en',
    language: 'EN',
    rows: ROWS,
    onSaveText: vi.fn(() =>
      Promise.resolve({ kind: 'saved', savedAt: 1, revision: 2 } as const),
    ),
    onMarkReviewed: vi.fn(() =>
      Promise.resolve({ kind: 'marked', marked: 1 } as const),
    ),
    ...overrides,
  }
  render(<TranslationEditor {...props} />)
  return props
}

test('the Italian is read only beside the locale text of every field', () => {
  renderEditor()

  const source = screen.getByLabelText('IT · originale · Sommario')
  expect(source.getAttribute('readonly')).not.toBeNull()
  expect(screen.getByLabelText('EN · Sommario').textContent).toBe(
    'A compass for teams',
  )
  expect(screen.getByText('manca')).toBeDefined()
  expect(screen.getByText('da rivedere')).toBeDefined()
})

test('leaving a field saves that field alone', async () => {
  const props = renderEditor()
  const field = screen.getByLabelText('EN · Titolo')

  fireEvent.change(field, { target: { value: 'Compass' } })
  fireEvent.blur(field)

  await waitFor(() => {
    expect(props.onSaveText).toHaveBeenCalledWith('title', 'Compass')
  })
  expect(props.onSaveText).toHaveBeenCalledTimes(1)
  expect(await screen.findByText('Salvato')).toBeDefined()
})

test('leaving a field unchanged saves nothing', () => {
  const props = renderEditor()

  fireEvent.blur(screen.getByLabelText('EN · Sommario'))

  expect(props.onSaveText).not.toHaveBeenCalled()
})

test('a save for a document that changed says to try again', async () => {
  renderEditor({
    onSaveText: vi.fn(() => Promise.resolve({ kind: 'stale' } as const)),
  })
  const field = screen.getByLabelText('EN · Titolo')

  fireEvent.change(field, { target: { value: 'Compass' } })
  fireEvent.blur(field)

  expect(
    await screen.findByText(/Il contenuto è cambiato altrove/),
  ).toBeDefined()
})

test('reviewing a field saves what was typed and then marks it', async () => {
  const props = renderEditor()
  fireEvent.change(screen.getByLabelText('EN · Sommario'), {
    target: { value: 'A compass for every team' },
  })

  fireEvent.click(
    screen.getByRole('button', { name: 'Segna come rivista: Sommario' }),
  )

  await waitFor(() => {
    expect(props.onMarkReviewed).toHaveBeenCalledWith(['summary'])
  })
  expect(props.onSaveText).toHaveBeenCalledWith(
    'summary',
    'A compass for every team',
  )
})

test('a missing text cannot be marked reviewed, and copying the original fills it', async () => {
  const props = renderEditor()

  const review = screen.getByRole('button', {
    name: 'Segna come rivista: Titolo',
  })
  expect(
    review.hasAttribute('disabled') ||
      review.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  fireEvent.click(
    screen.getByRole('button', { name: 'Copia l’originale in Titolo' }),
  )

  await waitFor(() => {
    expect(props.onSaveText).toHaveBeenCalledWith('title', 'Bussola')
  })
})

test('mark everything reviewed sends every field not yet reviewed', async () => {
  const props = renderEditor()

  fireEvent.click(
    screen.getByRole('button', { name: 'Segna tutto come rivisto' }),
  )

  await waitFor(() => {
    expect(props.onMarkReviewed).toHaveBeenCalledWith(['summary'])
  })
})

test('a document with no Italian text says so', () => {
  renderEditor({ rows: [] })

  expect(screen.getByText(/non ha ancora testi in italiano/)).toBeDefined()
})
