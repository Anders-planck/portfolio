// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { toFindingPlace } from '../../entities/release/to-finding-text'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { NoteChecks } from './note-checks'

afterEach(cleanup)

/** Where the rows are read: a missing summary would lead to its field. */
const ROW = { locale: 'it', onReachSummary: () => undefined } as const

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
