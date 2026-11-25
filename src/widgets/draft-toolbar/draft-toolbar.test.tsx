// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { SaveState } from '../../features/draft-autosave/use-draft-autosave'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { DraftToolbar } from './draft-toolbar'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

afterEach(cleanup)

runWithoutWebAnimations()

const HOME_PAGE = { collection: 'page', key: 'home' } as const

function renderToolbar(saveState: SaveState, revision: number | null = 4) {
  render(
    <DraftToolbar
      document={HOME_PAGE}
      locale="it"
      revision={revision}
      saveState={saveState}
      onLocaleChange={vi.fn()}
      onRetry={vi.fn()}
    />,
  )
}

const isDisabled = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true'

test('with everything saved, preview and publish are open', () => {
  renderToolbar({
    kind: 'saved',
    savedAt: new Date(2026, 10, 25, 9, 5).getTime(),
  })

  expect(screen.getByText('Salvato · 09:05')).toBeDefined()
  expect(isDisabled('Anteprima')).toBe(false)
  expect(isDisabled('Pubblica')).toBe(false)
})

test('unsaved edits hold back preview and publish', () => {
  renderToolbar({ kind: 'unsaved' })

  expect(isDisabled('Anteprima')).toBe(true)
  expect(isDisabled('Pubblica')).toBe(true)
})

test('a document never saved has nothing to preview', () => {
  renderToolbar({ kind: 'saved', savedAt: null }, null)

  expect(isDisabled('Anteprima')).toBe(true)
})
