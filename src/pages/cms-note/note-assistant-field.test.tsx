// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'

import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { noteDraftQueryOptions } from '../../entities/note/note-draft'
import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CmsNotePage } from './cms-note-page'

const calls = vi.hoisted(() => ({
  start: vi.fn(() => Promise.resolve({ status: 'started' })),
  accept: vi.fn<() => Promise<unknown>>(),
  other: vi.fn(() => Promise.resolve({ savedAt: 0 })),
}))
vi.mock('convex/react', async () => {
  const server = await import('convex/server')
  return {
    useMutation: (reference: Parameters<typeof server.getFunctionName>[0]) => {
      const name = server.getFunctionName(reference)
      if (name === 'ai:start') return calls.start
      return name === 'ai:accept' ? calls.accept : calls.other
    },
  }
})

const NOTE_KEY = 'note-review'

// happy-dom rejects the `finished` promise of cancelled animations.
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    value: undefined,
    configurable: true,
  })
})
afterAll(() => {
  if (animate !== undefined) {
    Object.defineProperty(Element.prototype, 'animate', animate)
  }
})
afterEach(cleanup)

const toTarget = (field: 'title' | 'summary' | 'body') => ({
  kind: 'field' as const,
  collection: 'note' as const,
  key: NOTE_KEY,
  field,
  locale: 'it' as const,
})

async function renderEditor() {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    noteDraftQueryOptions(NOTE_KEY, 'it').queryKey,
    EDITABLE_NOTE,
  )
  queryClient.setQueryData(convexQueryOptions(api.ai.getStatus, {}).queryKey, {
    isConfigured: true,
    budgetUsd: 5,
    spentUsd: 0,
    pendingCount: 0,
    requestCount: 0,
  })
  for (const field of ['title', 'summary', 'body'] as const) {
    queryClient.setQueryData(
      convexQueryOptions(api.ai.listSuggestions, { target: toTarget(field) })
        .queryKey,
      field === 'body'
        ? [
            {
              id: 's1' as Id<'aiSuggestions'>,
              target: toTarget('body'),
              mode: 'rewrite' as const,
              status: 'ready' as const,
              before: EDITABLE_NOTE.content.body,
              after: 'Testo proposto.',
              rationale: '',
              model: 'claude-sonnet-5-5',
              estimatedCostUsd: 0,
              createdAt: 1,
            },
          ]
        : [],
    )
  }
  renderAtPath(
    <CmsNotePage noteKey={NOTE_KEY} />,
    '/cms/note/note-review',
    queryClient,
  )
  await screen.findByLabelText('Titolo')
}

const openSettings = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Impostazioni' }))
}
const focusField = (label: string) => {
  act(() => {
    screen.getByLabelText(label).focus()
  })
}

test('with no text touched yet, the assistant works on the body', async () => {
  await renderEditor()
  openSettings()

  expect(screen.getByText('Campo: Testo in Markdown')).toBeDefined()
})

test('the assistant says the text it works on, the one being written', async () => {
  await renderEditor()
  openSettings()

  focusField('Sintesi')
  expect(screen.getByText('Campo: Sintesi')).toBeDefined()
  focusField('Titolo')
  expect(screen.getByText('Campo: Titolo')).toBeDefined()
})

test('its button asks for the text written in last, though the focus left it', async () => {
  await renderEditor()
  focusField('Sintesi')
  openSettings()
  const button = screen.getByRole('button', { name: 'Accorcia la sintesi' })
  act(() => {
    button.focus()
  })

  await act(async () => {
    fireEvent.click(button)
    await Promise.resolve()
  })

  expect(calls.start).toHaveBeenCalledWith({
    target: toTarget('summary'),
    mode: 'shorten',
  })
})

test('a proposal goes to the text it was asked for, wherever the owner is', async () => {
  let answer: (value: unknown) => void = () => undefined
  calls.accept.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve
    }),
  )
  await renderEditor()
  openSettings()
  fireEvent.click(screen.getByRole('button', { name: 'Accetta' }))

  focusField('Titolo')
  await act(async () => {
    answer({ kind: 'done' })
    await Promise.resolve()
  })

  expect(screen.getByLabelText('Testo in Markdown')).toHaveProperty(
    'value',
    'Testo proposto.',
  )
  expect(screen.getByLabelText('Titolo')).toHaveProperty(
    'value',
    EDITABLE_NOTE.content.title,
  )
})
