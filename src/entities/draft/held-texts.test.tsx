// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { readFieldInError } from './entry-errors'
import { HeldTexts } from './held-texts'
import { RefusingTextInput } from './refusing-text-input'

afterEach(cleanup)

function Page({ scope, isOpen }: { scope: string; isOpen: boolean }) {
  return (
    <HeldTexts scope={scope}>
      {isOpen && (
        <RefusingTextInput
          key={scope}
          field="code"
          label="Codice"
          value="ab"
          isAccepted={(text) => /^[a-z]+$/.test(text)}
          refusal="Solo lettere minuscole."
          onChange={() => undefined}
        />
      )}
    </HeldTexts>
  )
}

const readCode = () =>
  screen.getByRole<HTMLInputElement>('textbox', { name: 'Codice' }).value

test('refused text outlives its field, in its own scope only', () => {
  const { rerender } = render(<Page scope="it" isOpen />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Codice' }), {
    target: { value: 'A1' },
  })

  rerender(<Page scope="it" isOpen={false} />)
  expect(readFieldInError()).toBe('Codice')
  rerender(<Page scope="en" isOpen />)
  expect(readCode()).toBe('ab')
  expect(readFieldInError()).toBeNull()
  rerender(<Page scope="it" isOpen />)
  expect(readCode()).toBe('A1')
})
