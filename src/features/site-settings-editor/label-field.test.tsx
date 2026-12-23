// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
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
  // As the editors hold it: the word handed out comes back as `stored`.
  function Held() {
    const [stored, setStored] = useState('Opere')
    return (
      <LabelField
        label="Lavori"
        stored={stored}
        builtIn="Lavori"
        maxLength={8}
        onChange={setStored}
      />
    )
  }
  render(<Held />)
  const input = screen.getByLabelText<HTMLInputElement>('Lavori')

  write(input, '')

  expect(input.value).toBe('')
})

test('a word written from outside shows, and typing goes on from it', () => {
  const onChange = vi.fn()
  const field = (stored: string) => (
    <LabelField
      label="Titolo"
      stored={stored}
      builtIn="Home"
      maxLength={60}
      onChange={onChange}
    />
  )
  const { rerender } = render(field(''))

  // The assistant's applied title.
  rerender(field('Proposto'))
  const input = screen.getByLabelText<HTMLInputElement>('Titolo')
  expect(input.value).toBe('Proposto')
  write(input, 'Proposto!')

  expect(onChange).toHaveBeenLastCalledWith('Proposto!')
})
