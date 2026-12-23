// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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
    itemKey: 'project/bussola/en',
    description: 'Progetto',
    onClose: vi.fn(),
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

function findTarget(field: string) {
  return within(screen.getByRole('region', { name: field })).getByRole(
    'textbox',
    { name: /^Inglese · / },
  )
}

test('the Italian is read only beside the locale text of every field', () => {
  renderEditor()

  const summary = within(screen.getByRole('region', { name: 'Sommario' }))
  expect(summary.getByText('Una bussola per i team')).toBeDefined()
  expect(summary.getAllByRole('textbox')).toHaveLength(1)
  expect(findTarget('Sommario').textContent).toBe('A compass for teams')
  const title = within(screen.getByRole('region', { name: 'Titolo' }))
  expect(title.getByText('Manca')).toBeDefined()
  expect(summary.getByText('Da rivedere')).toBeDefined()
})

test('leaving a field saves that field alone', async () => {
  const props = renderEditor()
  const field = findTarget('Titolo')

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

  fireEvent.blur(findTarget('Sommario'))

  expect(props.onSaveText).not.toHaveBeenCalled()
})

test('a save for a document that changed says to try again', async () => {
  renderEditor({
    onSaveText: vi.fn(() => Promise.resolve({ kind: 'stale' } as const)),
  })
  const field = findTarget('Titolo')

  fireEvent.change(field, { target: { value: 'Compass' } })
  fireEvent.blur(field)

  expect(
    await screen.findByText(/Il contenuto è cambiato altrove/),
  ).toBeDefined()
})

test('reviewing a field saves what was typed and then marks it', async () => {
  const props = renderEditor()
  fireEvent.change(findTarget('Sommario'), {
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
