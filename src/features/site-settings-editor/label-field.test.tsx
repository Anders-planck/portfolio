// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { LabelField } from './label-field'

afterEach(cleanup)

function renderField(stored: string) {
  const onChange = vi.fn()
  render(
    <LabelField
      label="Lavori"
      stored={stored}
      builtIn="Lavori"
      maxLength={8}
      onChange={onChange}
    />,
  )
  return { onChange, input: screen.getByLabelText<HTMLInputElement>('Lavori') }
}

const write = (input: HTMLInputElement, value: string) => {
  fireEvent.change(input, { target: { value } })
}

test('with no word written the field shows the built-in one', () => {
  expect(renderField('').input.value).toBe('Lavori')
})

test('a written word is kept, up to the limit', () => {
  const { onChange, input } = renderField('Opere')

  write(input, 'Realizzazioni')

  expect(onChange).toHaveBeenCalledWith('Realizza')
})

test('writing the built-in word stores nothing', () => {
  const { onChange, input } = renderField('Opere')

  write(input, 'Lavori')

  expect(onChange).toHaveBeenCalledWith('')
})

test('an emptied field stays empty while it is retyped', () => {
  const { input } = renderField('Opere')

  write(input, '')

  expect(input.value).toBe('')
})
