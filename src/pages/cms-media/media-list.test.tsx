// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CV_ENTRY, SCREENSHOT_ENTRY } from '../../entities/media/media.fixture'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { MediaList } from './media-list'

const COPY = CMS_MEDIA_MESSAGES.list

afterEach(cleanup)

function renderList(hasUnsaved = false) {
  const onOpen = vi.fn()
  render(
    <MediaList
      entries={[SCREENSHOT_ENTRY, CV_ENTRY]}
      openId={null}
      onOpen={onOpen}
      hasUnsaved={(mediaId) =>
        hasUnsaved && mediaId === SCREENSHOT_ENTRY.mediaId
      }
    />,
  )
  return onOpen
}

test('a row opens its upload', () => {
  const onOpen = renderList()
  expect(screen.getByText(COPY.pdf)).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: /cv-anders-planck/ }))

  expect(onOpen).toHaveBeenCalledWith(CV_ENTRY.mediaId)
})

test('a text that did not reach the backend is flagged on its row', () => {
  renderList(true)

  expect(screen.getAllByText(COPY.notSaved)).toHaveLength(1)
})
