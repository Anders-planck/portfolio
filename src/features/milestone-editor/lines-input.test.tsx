// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { LinesInput } from './lines-input'

afterEach(cleanup)

test('the lines are shown one per row and typing hands back the filled ones', () => {
  const onChange = vi.fn()
  render(
    <LinesInput label="Tag" lines={['React', 'Docker']} onChange={onChange} />,
  )

  const input = screen.getByLabelText('Tag')
  expect((input as HTMLTextAreaElement).value).toBe('React\nDocker')

  fireEvent.change(input, { target: { value: 'React\n\nDocker\nLaravel\n' } })
  expect(onChange).toHaveBeenLastCalledWith(['React', 'Docker', 'Laravel'])
  // The text stays as typed, so the empty line being written is not lost.
  expect((input as HTMLTextAreaElement).value).toBe(
    'React\n\nDocker\nLaravel\n',
  )
})
