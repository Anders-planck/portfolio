// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { readFieldInError } from './entry-errors'
import { RefusingTextInput } from './refusing-text-input'

afterEach(cleanup)

function renderInput() {
  const onChange = vi.fn()
  render(
    <RefusingTextInput
      field="code"
      label="Codice"
      value="ab"
      isAccepted={(text) => /^[a-z]+$/.test(text)}
      refusal="Solo lettere minuscole."
      onChange={onChange}
    />,
  )
  return { onChange, input: screen.getByRole('textbox', { name: 'Codice' }) }
}

test('refused text stays, marked with why, reported, never handed on', () => {
  const { onChange, input } = renderInput()

  fireEvent.change(input, { target: { value: 'A1' } })

  expect((input as HTMLInputElement).value).toBe('A1')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText('Solo lettere minuscole.')).not.toHaveLength(0)
  expect(readFieldInError()).toBe('Codice')
  expect(onChange).not.toHaveBeenCalled()
})

test('accepted or empty text is handed on and clears the error', () => {
  const { onChange, input } = renderInput()

  fireEvent.change(input, { target: { value: 'A1' } })
  fireEvent.change(input, { target: { value: '' } })

  expect(onChange).toHaveBeenCalledExactlyOnceWith('')
  expect(readFieldInError()).toBeNull()
})
