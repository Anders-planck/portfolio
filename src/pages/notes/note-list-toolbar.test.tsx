// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NoteListToolbar } from './note-list-toolbar'

afterEach(cleanup)

function renderToolbarAt(path: string, onTopicChange = vi.fn()) {
  renderAtPath(
    <NoteListToolbar
      topic="all"
      onTopicChange={onTopicChange}
      counts={new Map([['ai', 2]])}
      noteCount={2}
    />,
    path,
    new QueryClient(),
  )
}

test('the toolbar links the feed of the reader’s language', async () => {
  renderToolbarAt('/en')

  const link = await screen.findByRole('link', { name: 'RSS feed' })
  expect(link.getAttribute('href')).toBe('/en/note/rss.xml')
})

test('picking a topic reports it', async () => {
  const onTopicChange = vi.fn()
  renderToolbarAt('/', onTopicChange)

  fireEvent.click(await screen.findByRole('radio', { name: 'AI · 2' }))

  expect(onTopicChange).toHaveBeenCalledWith('ai')
})
