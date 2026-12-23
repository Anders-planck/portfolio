// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { SaveState } from '../../entities/draft/use-draft-autosave'
import { DraftHeader } from './draft-header'

const publishDraft = vi.fn()
vi.mock('../../entities/release/use-publish-draft', () => ({
  usePublishDraft: () => ({ publishState: { kind: 'idle' }, publishDraft }),
}))

afterEach(cleanup)

function renderHeader(saveState: SaveState) {
  render(
    <DraftHeader
      title="Pagine e capitoli"
      description="I capitoli della home"
      document={{ collection: 'page', key: 'home' }}
      revision={3}
      saveState={saveState}
      onRetry={vi.fn()}
    />,
  )
  return screen.getByRole('button', { name: 'Pubblica' })
}

test('publishing sends the revision on screen', () => {
  fireEvent.click(renderHeader({ kind: 'saved', savedAt: null }))

  expect(publishDraft).toHaveBeenCalledWith(3)
})

test('publishing waits until every edit is saved', () => {
  const publish = renderHeader({ kind: 'unsaved' })

  expect(
    publish.getAttribute('aria-disabled') ?? publish.getAttribute('disabled'),
  ).not.toBeNull()
})
