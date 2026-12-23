// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import type { NoteTextField } from '../../features/note-editor/note-text-fields'
import { NoteAssistants } from './note-assistants'

vi.mock('../../features/ai-assist/ai-assist', () => ({
  AiAssist: (props: {
    target: { field: string; locale: string; key: string }
    modes: readonly string[]
    currentText: string
    onApply: (text: string) => void
  }) => (
    <button
      type="button"
      onClick={() => {
        props.onApply(`Proposta per ${props.target.field}`)
      }}
    >
      {`${props.target.key} ${props.target.locale} ${props.target.field} ${props.modes.join(',')} ${props.currentText}`}
    </button>
  ),
}))

afterEach(cleanup)

function renderAssistant(field: NoteTextField, editContent = vi.fn()) {
  render(
    <NoteAssistants
      noteKey="cosa-cerco"
      locale="fr"
      field={field}
      form={{
        fields: EDITABLE_NOTE.fields,
        content: EDITABLE_NOTE.content,
        editFields: vi.fn(),
        editContent,
      }}
    />,
  )
  return editContent
}

test('one assistant, on one text in the locale edited, with its requests', () => {
  renderAssistant('summary')

  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(
    screen.getByRole('button', {
      name: 'cosa-cerco fr summary rewrite,shorten,clarity Errori tipici.',
    }),
  ).toBeDefined()
  expect(
    screen.getByRole('group', { name: 'Assistente per la sintesi' }),
  ).toBeDefined()
})

test('each text keeps its requests, and takes its own proposal', () => {
  renderAssistant('title')
  expect(screen.getByRole('button', { name: /fr title title / })).toBeDefined()
  cleanup()

  const editContent = renderAssistant('body')
  fireEvent.click(
    screen.getByRole('button', {
      name: /body rewrite,clarity,repetitions,verify-claims/,
    }),
  )

  expect(editContent).toHaveBeenCalledWith({ body: 'Proposta per body' })
})
