// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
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

test('each text has its assistant, in the locale edited, and takes its text', () => {
  const editContent = vi.fn()
  render(
    <NoteAssistants
      noteKey="cosa-cerco"
      locale="fr"
      form={{
        fields: EDITABLE_NOTE.fields,
        content: EDITABLE_NOTE.content,
        editFields: vi.fn(),
        editContent,
      }}
    />,
  )

  expect(
    screen.getByRole('button', {
      name: 'cosa-cerco fr summary rewrite,shorten,clarity Errori tipici.',
    }),
  ).toBeDefined()
  expect(
    screen.getByRole('group', { name: 'Assistente per il titolo' }),
  ).toBeDefined()
  fireEvent.click(
    screen.getByRole('button', {
      name: /body rewrite,clarity,repetitions,verify-claims/,
    }),
  )

  expect(editContent).toHaveBeenCalledWith({ body: 'Proposta per body' })
})
