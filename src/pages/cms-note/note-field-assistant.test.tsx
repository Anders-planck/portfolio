// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { toNoteAssistant } from './note-field-assistant'

vi.mock('../../features/ai-assist/ai-assist', () => ({
  AiAssist: (props: {
    target: unknown
    modes: readonly string[]
    currentText: string
  }) => (
    <p>{`${JSON.stringify(props.target)} ${props.modes.join(',')} ${props.currentText}`}</p>
  ),
}))

afterEach(cleanup)

test('the assistant of a note text works on that note, in the locale being edited', () => {
  const assistant = toNoteAssistant('cosa-cerco', 'fr')

  render(
    assistant({
      field: 'summary',
      modes: ['rewrite', 'shorten'],
      currentText: 'Un riassunto',
      onApply: vi.fn(),
    }),
  )

  expect(
    screen.getByText(
      '{"kind":"field","collection":"note","key":"cosa-cerco","field":"summary","locale":"fr"} rewrite,shorten Un riassunto',
    ),
  ).toBeDefined()
})
