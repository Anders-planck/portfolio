// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  CV_ENTRY,
  MEDIA_LIMITS,
  SCREENSHOT_ENTRY,
} from '../../entities/media/media.fixture'
import { RefusalBoundary } from '../../shared/convex/refusal-boundary.fixture'
import { MediaFileSection } from './media-file-section'

afterEach(cleanup)

function renderSection(entry = SCREENSHOT_ENTRY) {
  const onCreateUploadUrl = vi.fn(() =>
    Promise.resolve({ kind: 'ready' as const, uploadUrl: 'https://r2/put' }),
  )
  const onCompleteUpload = vi.fn(() =>
    Promise.resolve({ kind: 'recorded' as const, mediaId: entry.mediaId }),
  )
  render(
    <RefusalBoundary>
      <MediaFileSection
        entry={entry}
        file={{
          limits: MEDIA_LIMITS,
          onCreateUploadUrl,
          onCompleteUpload,
          onRemove: vi.fn(),
        }}
      />
    </RefusalBoundary>,
  )
  return { onCompleteUpload }
}

test('an image takes only another image', () => {
  renderSection()

  expect(
    screen.getByLabelText<HTMLInputElement>('Sostituisci il file').accept,
  ).toBe(
    MEDIA_LIMITS.acceptedMimes
      .filter((mime) => mime.startsWith('image/'))
      .join(','),
  )
})

test('a file takes only another file', () => {
  renderSection(CV_ENTRY)

  expect(
    screen.getByLabelText<HTMLInputElement>('Sostituisci il file').accept,
  ).toBe('application/pdf')
})

test('the new file is sent as the replacement of this media', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(null, { status: 200 }))),
  )
  const { onCompleteUpload } = renderSection(CV_ENTRY)

  fireEvent.change(screen.getByLabelText('Sostituisci il file'), {
    target: {
      files: [new File(['%PDF'], 'cv-nuovo.pdf', { type: 'application/pdf' })],
    },
  })

  await waitFor(() => {
    expect(onCompleteUpload).toHaveBeenCalledWith(
      expect.objectContaining({
        fileName: 'cv-nuovo.pdf',
        replacesMediaId: CV_ENTRY.mediaId,
      }),
    )
  })
  vi.unstubAllGlobals()
})
