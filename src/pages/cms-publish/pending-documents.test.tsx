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
  change: 'new',
  changes: [{ field: 'title', locale: 'it', before: null, after: 'Una nota' }],
}
const PROFILE: PendingDocument = {
  collection: 'profile',
  key: 'main',
  title: 'Anders',
  revision: 5,
  change: 'edited',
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
    documents?: PendingDocument[]
    findings?: PendingFinding[]
    selectedIds?: string[]
  } = {},
) {
  const onToggle = vi.fn()
  const onToggleAll = vi.fn()
  const onOpen = vi.fn()
  render(
    <PendingDocuments
      documents={overrides.documents ?? [NOTE, PROFILE]}
      findings={overrides.findings ?? []}
      selectedIds={new Set(overrides.selectedIds ?? ['note/uno'])}
      openId={null}
      onOpen={onOpen}
      onToggle={onToggle}
      onToggleAll={onToggleAll}
    />,
  )
  return { onToggle, onToggleAll, onOpen }
}

test('nothing pending says the site already shows the drafts', () => {
  render(
    <PendingDocuments
      documents={[]}
      findings={[]}
      selectedIds={new Set()}
      openId={null}
      onOpen={vi.fn()}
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
  expect(screen.getByText('Nuovo')).toBeDefined()
  expect(screen.getByText('Modificato')).toBeDefined()
  expect(screen.getByText('Nota · 1 campo')).toBeDefined()
  expect(screen.getByText('Profilo · 0 campi')).toBeDefined()
  expect(
    screen.getByRole('checkbox', { name: 'Includi Una nota' }),
  ).toBeDefined()
})

test('a deleted note still live is listed as leaving the site', () => {
  renderList({
    documents: [{ ...NOTE, change: 'removal', changes: [] }],
  })

  expect(screen.getByText('Eliminato')).toBeDefined()
  expect(screen.getByText('Nota · esce dal sito')).toBeDefined()
})

test('choosing a document tells the page which one and whether it is chosen', () => {
  const { onToggle } = renderList()

  fireEvent.click(screen.getByRole('checkbox', { name: 'Includi Anders' }))

  expect(onToggle).toHaveBeenCalledWith('profile/main', true)
})

test('a row opens its document without choosing it', () => {
  const { onOpen, onToggle } = renderList()

  fireEvent.click(screen.getByText('Una nota'))

  expect(onOpen).toHaveBeenCalledWith('note/uno')
  expect(onToggle).not.toHaveBeenCalled()
})

test('a document a rule blocks cannot be chosen and says why', () => {
  renderList({ findings: [BLOCK], selectedIds: ['profile/main'] })

  const checkbox = screen.getByRole('checkbox', { name: 'Includi Anders' })
  expect(
    checkbox.hasAttribute('disabled') ||
      checkbox.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  expect(screen.getByText('Bloccato')).toBeDefined()
})

test('a deleted project and a deleted stage say where they leave from', () => {
  renderList({
    documents: [
      {
        ...NOTE,
        collection: 'project',
        key: 'sdk',
        change: 'removal',
        changes: [],
      },
      {
        ...NOTE,
        collection: 'milestone',
        key: 'm1',
        change: 'removal',
        changes: [],
      },
    ],
  })

  expect(screen.getAllByText('Eliminato')).toHaveLength(2)
  expect(screen.getByText('Progetto · esce dal sito')).toBeDefined()
  expect(screen.getByText('Tappa · esce da Percorso')).toBeDefined()
})
