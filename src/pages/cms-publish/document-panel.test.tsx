// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { DocumentPanel } from './document-panel'

afterEach(cleanup)

test('the panel says what blocks a document, by field and language, and links its editor', () => {
  render(
    <DocumentPanel
      document={{
        collection: 'note',
        key: 'uno',
        title: 'Una nota',
        revision: 3,
        change: 'new',
        changes: [
          { field: 'title', locale: 'it', before: null, after: 'Una nota' },
        ],
      }}
      findings={[
        {
          rule: 'reserved-term',
          severity: 'block',
          field: 'subtitle',
          locale: 'it',
          message: 'x',
          collection: 'note',
          key: 'uno',
        },
      ]}
      onClose={() => undefined}
    />,
  )

  expect(screen.getByRole('alert').textContent).toBe(
    'Blocca la pubblicazione. Qui c’è un termine riservato: riscrivi il testo senza. Sottotitolo · italiano.',
  )
  // As on the boards, a blocked document has its changes without the heading.
  expect(screen.queryByText('Cosa cambia')).toBeNull()
  expect(screen.getByText('Una nota', { selector: ':not(h2)' })).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Apri l’editor' }).getAttribute('href'),
  ).toBe('/cms/note/uno')
})

test('a deleted note leaving the site says when, which address goes, and opens the Cestino', () => {
  render(
    <DocumentPanel
      document={{
        collection: 'note',
        key: 'uno',
        title: 'Nota vecchia',
        revision: -1,
        change: 'removal',
        changes: [],
        deletedAt: new Date(2026, 11, 20, 9, 0).getTime(),
        slug: 'nota-vecchia',
      }}
      findings={[]}
      onClose={() => undefined}
    />,
  )

  expect(screen.getByText('Eliminato')).toBeDefined()
  expect(screen.getByText('Nota · eliminata il 20 dicembre')).toBeDefined()
  expect(screen.getByRole('heading', { name: 'Cosa cambia' })).toBeDefined()
  expect(
    screen.getByText(
      'Con questa pubblicazione la nota esce dal sito e il suo indirizzo /note/nota-vecchia non risponde più. Resta nel Cestino: da lì puoi ripristinarla.',
    ),
  ).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Apri l’editor' })).toBeNull()
  expect(
    screen.getByRole('link', { name: 'Apri il Cestino' }).getAttribute('href'),
  ).toBe('/cms/cestino')
})

test('a note deleted for good while live has no Cestino to open', () => {
  render(
    <DocumentPanel
      document={{
        collection: 'note',
        key: 'uno',
        title: 'Nota vecchia',
        revision: -1,
        change: 'removal',
        changes: [],
        slug: 'nota-vecchia',
      }}
      findings={[]}
      onClose={() => undefined}
    />,
  )

  expect(screen.getByText('Nota · esce dal sito')).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Apri il Cestino' })).toBeNull()
})
