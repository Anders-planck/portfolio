// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { readFieldInError } from '../../entities/draft/entry-errors'
import { LinesInput } from './lines-input'

afterEach(cleanup)

test('the lines are shown one per row and typing hands back the filled ones', () => {
  const onChange = vi.fn()
  render(
    <LinesInput
      label="Tag"
      lines={['React', 'Docker']}
      maxLines={3}
      maxLength={8}
      onChange={onChange}
    />,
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

test('lines past the limits are kept as typed, not saved, and the error shows', () => {
  const onChange = vi.fn()
  render(
    <LinesInput
      label="Tag"
      lines={[]}
      maxLines={2}
      maxLength={5}
      onChange={onChange}
    />,
  )

  const input = screen.getByLabelText('Tag')
  fireEvent.change(input, { target: { value: 'React\nDockerfile\nPHP' } })

  expect(onChange).not.toHaveBeenCalled()
  expect(readFieldInError()).toBe('Tag')
  expect((input as HTMLTextAreaElement).value).toBe('React\nDockerfile\nPHP')
  expect(
    screen.getByText(/Troppo lungo: al massimo 2 righe di 5/),
  ).toBeDefined()
  expect(
    screen.getByText('Al massimo 2 righe, ciascuna di 5 caratteri.'),
  ).toBeDefined()

  fireEvent.change(input, { target: { value: 'React\nPHP' } })
  expect(onChange).toHaveBeenLastCalledWith(['React', 'PHP'])
  expect(screen.queryByText(/Troppo lungo/)).toBeNull()
})

test('lines over the limit are still there when the field comes back', () => {
  const keep = { store: new Map(), id: 'a:tags' }
  const field = (lines: string[]) => (
    <LinesInput
      label="Tag"
      lines={lines}
      maxLines={1}
      maxLength={8}
      keep={keep}
      onChange={vi.fn()}
    />
  )
  const { unmount } = render(field(['React']))
  fireEvent.change(screen.getByLabelText('Tag'), {
    target: { value: 'React\nDocker' },
  })
  unmount()

  render(field(['React']))
  expect(screen.getByLabelText<HTMLTextAreaElement>('Tag').value).toBe(
    'React\nDocker',
  )
})

test('lines saved elsewhere replace the old text', () => {
  const keep = { store: new Map(), id: 'a:tags' }
  keep.store.set('a:tags', { base: 'React', text: 'React\nDocker' })
  const field = (lines: string[]) => (
    <LinesInput
      label="Tag"
      lines={lines}
      maxLines={1}
      maxLength={8}
      keep={keep}
      onChange={vi.fn()}
    />
  )
  const { rerender } = render(field(['Laravel']))
  const input = screen.getByLabelText<HTMLTextAreaElement>('Tag')
  expect(input.value).toBe('Laravel')

  rerender(field(['PHP']))
  expect(input.value).toBe('PHP')
})
