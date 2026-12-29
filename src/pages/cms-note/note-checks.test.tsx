// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { toFindingPlace } from '../../entities/release/to-finding-text'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { NoteChecks } from './note-checks'

afterEach(cleanup)

/** Where the rows are read: a missing title or summary would lead to its field. */
const ROW = { locale: 'it', onReach: () => undefined } as const

const FINDING = {
  collection: 'note',
  key: 'note',
  field: 'x',
  rule: 'regola-nuova',
  message: '',
} as const

test('a note with no findings has passed the checks', () => {
  render(<NoteChecks {...ROW} findings={[]} />)

  expect(screen.getByText(CMS_MESSAGES.notes.editor.checksPassed)).toBeDefined()
})

test('a warning says nothing blocks, an unknown rule is named', () => {
  render(
    <NoteChecks
      {...ROW}
      findings={[{ ...FINDING, severity: 'warn', locale: null }]}
    />,
  )

  expect(screen.getByText(CMS_NOTE_MESSAGES.editor.noBlocks)).toBeDefined()
  expect(
    screen.getByText(CMS_MESSAGES.checks.otherFinding('regola-nuova')),
  ).toBeDefined()
})

test('with a blocking finding nothing claims the note can be published', () => {
  render(
    <NoteChecks
      {...ROW}
      findings={[{ ...FINDING, severity: 'block', locale: 'it' }]}
    />,
  )

  expect(screen.queryByText(CMS_NOTE_MESSAGES.editor.noBlocks)).toBeNull()
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
})

// The same words Pubblica says of it.
test('a finding says where it is as every screen does', () => {
  const finding = {
    ...FINDING,
    field: 'summary',
    severity: 'warn',
    locale: 'en',
  } as const

  render(<NoteChecks {...ROW} findings={[finding]} />)

  expect(screen.getByText(`Avviso · ${toFindingPlace(finding)}`)).toBeDefined()
})

test('a missing title and a missing summary each lead to their own field', () => {
  const onReach = vi.fn()
  render(
    <NoteChecks
      locale="it"
      onReach={onReach}
      findings={[
        { ...FINDING, rule: 'note-title', severity: 'block', locale: 'it' },
        { ...FINDING, rule: 'note-summary', severity: 'block', locale: 'it' },
      ]}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: /Manca il titolo/ }))
  fireEvent.click(screen.getByRole('button', { name: /Manca la sintesi/ }))

  expect(onReach.mock.calls).toEqual([['title'], ['summary']])
})
