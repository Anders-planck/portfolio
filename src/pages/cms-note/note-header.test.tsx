// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'

import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { NoteHeader } from './note-header'

const COPY = CMS_NOTE_MESSAGES.editor

// The locale switch animates; happy-dom rejects the cancel on unmount (see
// cms-note-page.test).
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

const FINDING = {
  collection: 'note',
  key: 'note',
  locale: 'it',
  rule: 'r',
  message: '',
} as const

function renderHeader(title: string) {
  const onOpen = vi.fn()
  render(
    <NoteHeader
      draft={{
        ...EDITABLE_NOTE,
        findings: [
          { ...FINDING, severity: 'block', field: 'title' },
          { ...FINDING, severity: 'warn', field: 'summary' },
        ],
      }}
      title={title}
      locale="it"
      onLocaleChange={vi.fn()}
      saveState={{ kind: 'saved', savedAt: null }}
      onRetry={vi.fn()}
      onOpen={onOpen}
    />,
  )
  return onOpen
}

test('an untitled note says so, with its state and what the checks found', () => {
  renderHeader('')

  expect(
    screen.getByRole('heading', { name: CMS_MESSAGES.notes.untitled }),
  ).toBeDefined()
  expect(screen.getByText(CMS_NOTE_MESSAGES.status.draft)).toBeDefined()
  expect(
    screen.getByText(`· ${COPY.blocks(1)} · ${COPY.warnings(1)}`, {
      exact: false,
    }),
  ).toBeDefined()
})

test('the save state and the count are one text, wrapping as one line', () => {
  renderHeader('')

  expect(
    screen.getByText(CMS_MESSAGES.save.neverSaved, { exact: false })
      .textContent,
  ).toBe(
    `${CMS_MESSAGES.save.neverSaved}\u00a0· ${COPY.blocks(1)} · ${COPY.warnings(1)}`,
  )
})

test('settings and publish each open their panel', () => {
  const onOpen = renderHeader('Titolo')

  fireEvent.click(screen.getByRole('button', { name: COPY.settings }))
  fireEvent.click(screen.getByRole('button', { name: COPY.publish }))

  expect(onOpen.mock.calls).toEqual([['settings'], ['publication']])
})
