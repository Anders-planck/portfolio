// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  type PendingDocument,
  PendingDocuments,
  type PendingFinding,
} from './pending-documents'

afterEach(cleanup)

const NOTE: PendingDocument = {
  collection: 'note',
  key: 'uno',
  title: 'Una nota',
  revision: 3,
  isNew: true,
  changes: [{ field: 'title', locale: 'it', before: null, after: 'Una nota' }],
}
const PROFILE: PendingDocument = {
  collection: 'profile',
  key: 'main',
  title: 'Anders',
  revision: 5,
  isNew: false,
  changes: [],
}
const BLOCK: PendingFinding = {
  rule: 'reserved-term',
  severity: 'block',
  field: 'subtitle',
  locale: 'it',
  message: 'x',
  collection: 'profile',
  key: 'main',
}

function renderList(
  overrides: {
    findings?: PendingFinding[]
    selectedIds?: string[]
  } = {},
) {
  const onToggle = vi.fn()
  const onToggleAll = vi.fn()
  render(
    <PendingDocuments
      documents={[NOTE, PROFILE]}
      findings={overrides.findings ?? []}
      selectedIds={new Set(overrides.selectedIds ?? ['note/uno'])}
      onToggle={onToggle}
      onToggleAll={onToggleAll}
    />,
  )
  return { onToggle, onToggleAll }
}

test('nothing pending says the site already shows the drafts', () => {
  render(
    <PendingDocuments
      documents={[]}
      findings={[]}
      selectedIds={new Set()}
      onToggle={vi.fn()}
      onToggleAll={vi.fn()}
    />,
  )

  expect(
    screen.getByText(
      'Non c’è niente da pubblicare: il sito mostra già le bozze.',
    ),
  ).toBeDefined()
})

test('each document is listed with its kind, new or changed', () => {
  renderList()

  expect(screen.getByText('2 modifiche')).toBeDefined()
  expect(screen.getByText('nuovo')).toBeDefined()
  expect(screen.getByText('modificato')).toBeDefined()
  expect(
    screen.getByRole('checkbox', { name: /Nota · Una nota/ }),
  ).toBeDefined()
})

test('choosing a document tells the page which one and whether it is chosen', () => {
  const { onToggle } = renderList()

  fireEvent.click(screen.getByRole('checkbox', { name: /Profilo · Anders/ }))

  expect(onToggle).toHaveBeenCalledWith(PROFILE, true)
})

test('a document a rule blocks cannot be chosen and says why', () => {
  renderList({ findings: [BLOCK], selectedIds: ['profile/main'] })

  const checkbox = screen.getByRole('checkbox', { name: /Profilo · Anders/ })
  expect(
    checkbox.hasAttribute('disabled') ||
      checkbox.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  expect(screen.getByText('bloccato dai controlli')).toBeDefined()
  expect(
    screen.getByText('Qui c’è un termine riservato: riscrivi il testo senza.'),
  ).toBeDefined()
})
