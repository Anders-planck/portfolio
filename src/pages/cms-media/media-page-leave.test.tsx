// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { LEAVE_SAVE_WAIT_MS } from '../../entities/draft/leave-guard'
import {
  closeTab,
  renderInLeaveGuard,
} from '../../entities/draft/leave-guard.fixture'
import {
  MEDIA_LIMITS,
  SCREENSHOT_ENTRY,
} from '../../entities/media/media.fixture'
import type { AltSaveOutcome } from '../../entities/media/media-library-query-options'
import { MediaPage } from './media-page'
import type { SaveAlt } from './use-alt-drafts'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const LEAVE = 'Uscire senza salvare?'
const SAVED: AltSaveOutcome = { kind: 'saved', savedAt: 1 }

/** Media inside the CMS's guard, the screenshot's panel open. */
async function renderPage(onSaveAlt: SaveAlt) {
  const router = renderInLeaveGuard(
    <MediaPage
      library={{
        isStorageConfigured: true,
        hasImageVariants: false,
        limits: MEDIA_LIMITS,
        media: [SCREENSHOT_ENTRY],
      }}
      onCreateUploadUrl={vi.fn()}
      onCompleteUpload={vi.fn()}
      onSaveAlt={onSaveAlt}
    />,
    '/cms/media',
  )
  fireEvent.click(await screen.findByRole('button', { name: /bussola-chat/ }))
  return router
}

/** `text` typed into the English alt, the focus still in the field. */
async function typeAlt(text: string, locale = 'English') {
  const field = await screen.findByRole('textbox', { name: `Alt · ${locale}` })
  field.focus()
  fireEvent.change(field, { target: { value: text } })
  return field
}

function closePanel() {
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
}

test('another page saves an alt still in its field, and asks nothing', async () => {
  const onSaveAlt = vi.fn<SaveAlt>(() => Promise.resolve(SAVED))
  const router = await renderPage(onSaveAlt)
  await typeAlt('Chat di Bussola, in inglese')

  await act(async () => {
    await router.navigate({ to: '/cms' })
  })

  expect(onSaveAlt).toHaveBeenCalledWith({
    mediaId: SCREENSHOT_ENTRY.mediaId,
    locale: 'en',
    alt: 'Chat di Bussola, in inglese',
  })
  expect(router.history.location.pathname).toBe('/cms')
})

test('a closing tab is warned of an alt still in its field', async () => {
  await renderPage(vi.fn<SaveAlt>(() => new Promise(() => undefined)))
  await typeAlt('Chat di Bussola, in inglese')

  expect(closeTab()).toBe(true)
})

test('a closing tab is not warned of an untouched alt', async () => {
  await renderPage(vi.fn<SaveAlt>())

  expect(closeTab()).toBe(false)
})

test('a save that fails asks before leaving', async () => {
  const router = await renderPage(
    vi.fn<SaveAlt>(() => Promise.reject(new Error('down'))),
  )
  await typeAlt('Chat di Bussola, in inglese')

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(router.history.location.pathname).toBe('/cms/media')
})

test('a server that does not answer is asked about after the wait', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const router = await renderPage(
    vi.fn<SaveAlt>(() => new Promise(() => undefined)),
  )
  await typeAlt('Chat di Bussola, in inglese')

  act(() => {
    void router.navigate({ to: '/cms' })
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_WAIT_MS)
  })

  expect(screen.getByRole('dialog', { name: LEAVE })).toBeDefined()
})

test('an alt emptied asks before leaving', async () => {
  const router = await renderPage(
    vi.fn<SaveAlt>(() =>
      Promise.resolve({ kind: 'refused', reason: 'empty' } as const),
    ),
  )
  await typeAlt('', 'Italiano')

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
})

test('an alt over the limit asks before leaving, and is not sent', async () => {
  const onSaveAlt = vi.fn<SaveAlt>(() => Promise.resolve(SAVED))
  const router = await renderPage(onSaveAlt)
  await typeAlt('x'.repeat(MEDIA_LIMITS.maxAltLength + 1))

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(onSaveAlt).not.toHaveBeenCalled()
})

test('a refused alt in a closed panel asks before leaving', async () => {
  const router = await renderPage(
    vi.fn<SaveAlt>(() =>
      Promise.resolve({ kind: 'refused', reason: 'reserved-term' } as const),
    ),
  )
  await typeAlt('Un termine riservato')
  closePanel()
  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
})

test('a closing tab is warned while leaving waits for a save', async () => {
  const router = await renderPage(
    vi.fn<SaveAlt>(() => new Promise(() => undefined)),
  )
  await typeAlt('Chat di Bussola, in inglese')

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(closeTab()).toBe(true)
})
