// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { LEAVE_SAVE_WAIT_MS } from '../../entities/draft/leave-guard'
import {
  closeTab,
  renderInLeaveGuard,
} from '../../entities/draft/leave-guard.fixture'
import { AUTOSAVE_DELAY_MS } from '../../entities/draft/use-draft-autosave'
import {
  TranslationFieldRow,
  type TranslationFieldRowProps,
} from './translation-field-row'
import type { TranslationRow } from './translations-types'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const LEAVE = 'Uscire senza salvare?'
const ROW: TranslationRow = {
  field: 'chapters.hero.title',
  source: 'Ciao',
  text: 'Hello',
  state: 'to-review',
}
type SaveText = TranslationFieldRowProps['onSaveText']
const SAVED = { kind: 'saved', savedAt: 1, revision: 2 } as const

/** The row, and a button that changes its text elsewhere (another tab). */
function Row({ onSaveText }: { onSaveText: SaveText }) {
  const [row, setRow] = useState(ROW)
  return (
    <>
      <TranslationFieldRow
        row={row}
        locale="en"
        onSaveText={onSaveText}
        onMarkReviewed={vi.fn()}
      />
      <button
        type="button"
        onClick={() => {
          setRow({ ...row, text: 'Hello from elsewhere' })
        }}
      >
        altrove
      </button>
    </>
  )
}

/** The row inside the CMS's guard, `text` typed with the focus still in it. */
async function typeText(onSaveText: SaveText, text = 'Hi there') {
  const router = renderInLeaveGuard(
    <Row onSaveText={onSaveText} />,
    '/cms/traduzioni',
  )
  const field = await screen.findByRole('textbox', { name: /^Inglese · / })
  field.focus()
  fireEvent.change(field, { target: { value: text } })
  return { router, field }
}

const leave = (router: Awaited<ReturnType<typeof typeText>>['router']) => {
  act(() => {
    void router.navigate({ to: '/cms' })
  })
}

test('a pause in typing saves the text, the focus left where it was', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const onSaveText = vi.fn<SaveText>(() => Promise.resolve(SAVED))
  const { field } = await typeText(onSaveText)

  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })

  expect(onSaveText).toHaveBeenCalledExactlyOnceWith(ROW.field, 'Hi there')
  expect(document.activeElement).toBe(field)
  expect(field).toHaveProperty('value', 'Hi there')
})

test('a closing tab is warned of a text not saved yet', async () => {
  await typeText(vi.fn<SaveText>(() => new Promise(() => undefined)))

  expect(closeTab()).toBe(true)
})

test('another page saves a text not saved yet, and asks nothing', async () => {
  const onSaveText = vi.fn<SaveText>(() => Promise.resolve(SAVED))
  const { router } = await typeText(onSaveText)

  await act(async () => {
    await router.navigate({ to: '/cms' })
  })

  expect(onSaveText).toHaveBeenCalledWith(ROW.field, 'Hi there')
  expect(router.history.location.pathname).toBe('/cms')
})

test('a save that fails asks before leaving', async () => {
  const { router } = await typeText(
    vi.fn<SaveText>(() => Promise.reject(new Error('down'))),
  )

  leave(router)

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
})

test('a refused text asks before leaving', async () => {
  const { router } = await typeText(
    vi.fn<SaveText>(() =>
      Promise.resolve({ kind: 'refused', reason: 'too-long' } as const),
    ),
  )

  leave(router)

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
})

test('a server that does not answer is asked about after the wait', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { router } = await typeText(
    vi.fn<SaveText>(() => new Promise(() => undefined)),
  )

  leave(router)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_WAIT_MS)
  })

  expect(screen.getByRole('dialog', { name: LEAVE })).toBeDefined()
})

test('a text held by a change made elsewhere is not saved, and asks', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const onSaveText = vi.fn<SaveText>(() => Promise.resolve(SAVED))
  const { router } = await typeText(onSaveText)
  fireEvent.click(screen.getByRole('button', { name: 'altrove' }))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })

  leave(router)

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(onSaveText).not.toHaveBeenCalled()
})

test('a review that fails asks nothing on leaving: the text is saved', async () => {
  const onMarkReviewed = vi.fn(() => Promise.reject(new Error('down')))
  const router = renderInLeaveGuard(
    <TranslationFieldRow
      row={ROW}
      locale="en"
      onSaveText={vi.fn<SaveText>(() => Promise.resolve(SAVED))}
      onMarkReviewed={onMarkReviewed}
    />,
    '/cms/traduzioni',
  )
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Segna come rivista: Capitolo · Hero · Titolo',
    }),
  )
  expect(await screen.findByText('Non salvato: riprova.')).toBeDefined()

  await act(async () => {
    await router.navigate({ to: '/cms' })
  })

  expect(router.history.location.pathname).toBe('/cms')
})

test('a failed text typed back to the saved one asks nothing on leaving', async () => {
  const { router, field } = await typeText(
    vi.fn<SaveText>(() => Promise.reject(new Error('down'))),
  )
  fireEvent.blur(field)
  expect(await screen.findByText('Non salvato: riprova.')).toBeDefined()
  field.focus()
  fireEvent.change(field, { target: { value: ROW.text } })
  fireEvent.blur(field)

  await act(async () => {
    await router.navigate({ to: '/cms' })
  })

  expect(router.history.location.pathname).toBe('/cms')
})

test('a failed text replaced by a change made elsewhere asks nothing on leaving', async () => {
  const { router, field } = await typeText(
    vi.fn<SaveText>(() => Promise.reject(new Error('down'))),
  )
  // Left for good: leaving has no field to take the focus from.
  act(() => {
    field.blur()
  })
  expect(await screen.findByText('Non salvato: riprova.')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: 'altrove' }))
  expect(field).toHaveProperty('value', 'Hello from elsewhere')
  await act(async () => {
    await router.navigate({ to: '/cms' })
  })

  expect(router.history.location.pathname).toBe('/cms')
})

test('a closing tab is warned while a later save is on its way', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const answers: ((outcome: typeof SAVED) => void)[] = []
  const onSaveText = vi.fn<SaveText>(
    () =>
      new Promise((resolve) => {
        answers.push(resolve)
      }),
  )
  const { field } = await typeText(onSaveText, 'uno')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
  fireEvent.change(field, { target: { value: 'uno due' } })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
  expect(onSaveText).toHaveBeenCalledTimes(2)
  expect(closeTab()).toBe(true)

  await act(async () => {
    answers[0]?.(SAVED)
    await Promise.resolve()
  })

  expect(closeTab()).toBe(true)
})

test('a closing tab is warned while leaving waits for a save', async () => {
  const { router } = await typeText(
    vi.fn<SaveText>(() => new Promise(() => undefined)),
  )

  leave(router)

  expect(closeTab()).toBe(true)
})

test('an earlier save that fails after a later one saved changes nothing', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const answers: { resolve: (o: typeof SAVED) => void; reject: () => void }[] =
    []
  // The first two saves answer by hand; leaving's own save answers at once.
  const onSaveText = vi.fn<SaveText>(() =>
    answers.length < 2
      ? new Promise((resolve, reject) => {
          answers.push({
            resolve,
            reject: () => {
              reject(new Error('down'))
            },
          })
        })
      : Promise.resolve(SAVED),
  )
  const { field, router } = await typeText(onSaveText, 'uno')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
  fireEvent.change(field, { target: { value: 'uno due' } })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
  await act(async () => {
    answers[1]?.resolve(SAVED)
    await Promise.resolve()
  })
  await act(async () => {
    answers[0]?.reject()
    await Promise.resolve()
  })

  expect(screen.queryByText('Non salvato: riprova.')).toBeNull()
  await act(async () => {
    await router.navigate({ to: '/cms' })
  })
  expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull()
  expect(router.history.location.pathname).toBe('/cms')
})
