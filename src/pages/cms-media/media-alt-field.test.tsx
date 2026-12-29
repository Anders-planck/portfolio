// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SCREENSHOT_ENTRY } from '../../entities/media/media.fixture'
import type { MediaEntry } from '../../entities/media/media-library-query-options'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { MediaAltField } from './media-alt-field'

const COPY = CMS_MEDIA_MESSAGES.panel
const ITALIAN = CMS_MEDIA_MESSAGES.locales.it

afterEach(cleanup)

function renderField(
  entry: MediaEntry = SCREENSHOT_ENTRY,
  text = 'Chat di Bussola',
) {
  const drafts = {
    read: () => ({
      text,
      base: text,
      sent: null,
      saveState: 'unchanged' as const,
    }),
    edit: vi.fn(),
    commit: vi.fn(),
    hasUnsaved: () => false,
    markReviewed: vi.fn(() => Promise.resolve()),
    save: vi.fn(),
    keptFields: () => [],
    sending: () => undefined,
  }
  const rendered = render(
    <MediaAltField
      entry={entry}
      locale="it"
      maxAltLength={300}
      drafts={drafts}
    />,
  )
  return { ...rendered, drafts }
}

const SLOT = {
  mediaId: SCREENSHOT_ENTRY.mediaId,
  locale: 'it',
  savedAlt: 'Chat di Bussola',
}

test('typing edits the draft, leaving the field or closing it commits', () => {
  const { drafts, unmount } = renderField()
  const field = screen.getByRole('textbox', {
    name: COPY.fieldLabel(ITALIAN),
  })

  fireEvent.change(field, { target: { value: 'Bussola' } })
  fireEvent.blur(field)
  unmount()

  expect(drafts.edit).toHaveBeenCalledWith(SLOT, 'Bussola')
  expect(drafts.commit.mock.calls).toEqual([[SLOT], [SLOT]])
})

test('an alt to review can be marked as reviewed', () => {
  const { drafts } = renderField({
    ...SCREENSHOT_ENTRY,
    alts: [{ locale: 'it', alt: 'Chat di Bussola', reviewState: 'to-review' }],
  })
  expect(screen.getByText(COPY.fieldToReview)).toBeDefined()

  fireEvent.click(
    screen.getByRole('button', { name: COPY.markReviewedFor(ITALIAN) }),
  )

  expect(drafts.markReviewed).toHaveBeenCalledWith(SLOT)
})

test('an empty alt counts its characters too, as the Media boards draw it', () => {
  renderField(SCREENSHOT_ENTRY, '')

  expect(screen.getByText('0 di 300 caratteri')).toBeDefined()
})
