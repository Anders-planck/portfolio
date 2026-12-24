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
        isNew: true,
        isRemoval: false,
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

test('a deleted note leaving the site has no editor to open', () => {
  render(
    <DocumentPanel
      document={{
        collection: 'note',
        key: 'uno',
        title: 'Una nota',
        revision: -1,
        isNew: false,
        isRemoval: true,
        changes: [],
      }}
      findings={[]}
      onClose={() => undefined}
    />,
  )

  expect(screen.getByText('Esce dal sito')).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Apri l’editor' })).toBeNull()
})
