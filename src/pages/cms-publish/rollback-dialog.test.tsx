// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import type { ReleaseEntry } from './release-list'
import { RollbackDialog, type RollbackPreviewState } from './rollback-dialog'

afterEach(cleanup)

const RELEASE: ReleaseEntry = {
  releaseId: 'r1' as Id<'releases'>,
  kind: 'publish',
  status: 'published',
  note: '',
  at: Date.UTC(2026, 11, 2, 9, 0),
  failure: null,
  restoredReleaseId: null,
  documents: [],
  warningCount: 0,
  isCurrent: false,
}

function renderDialog(previewState: RollbackPreviewState, hasFailed = false) {
  const onConfirm = vi.fn(() => Promise.resolve())
  render(
    <RollbackDialog
      release={RELEASE}
      previewState={previewState}
      hasFailed={hasFailed}
      onConfirm={onConfirm}
      onClose={vi.fn()}
    />,
  )
  return { onConfirm }
}

function isOff(button: HTMLElement) {
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  )
}

test('it lists what each document does online before going back', () => {
  const { onConfirm } = renderDialog({
    kind: 'ready',
    preview: {
      kind: 'effects',
      effects: [
        {
          collection: 'note',
          key: 'uno',
          title: 'Una nota',
          effect: 'unpublished',
        },
        {
          collection: 'profile',
          key: 'main',
          title: 'Anders',
          effect: 'restored',
        },
      ],
    },
  })

  expect(screen.getByText('Nota · Una nota')).toBeDefined()
  expect(screen.getByText('va offline')).toBeDefined()
  expect(screen.getByText('torna alla versione di allora')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Torna indietro' }))
  expect(onConfirm).toHaveBeenCalledTimes(1)
})

test('while the effects load, going back is not possible yet', () => {
  renderDialog({ kind: 'loading' })

  expect(isOff(screen.getByRole('button', { name: 'Torna indietro' }))).toBe(
    true,
  )
})

test('a lost preview and a failed rollback say so', () => {
  renderDialog({ kind: 'failed' }, true)

  expect(screen.getByText('Non riuscito: riprova.')).toBeDefined()
})

test('a site that is already as it was says nothing changes', () => {
  renderDialog({ kind: 'ready', preview: { kind: 'effects', effects: [] } })

  expect(screen.getByText('Il sito è già com’era.')).toBeDefined()
})

test('a release that cannot be rolled back says why and cannot be confirmed', () => {
  renderDialog({ kind: 'ready', preview: { kind: 'not-rollbackable' } })

  expect(
    screen.getByText(/Non si può tornare a questa pubblicazione/),
  ).toBeDefined()
  expect(isOff(screen.getByRole('button', { name: 'Torna indietro' }))).toBe(
    true,
  )
})
