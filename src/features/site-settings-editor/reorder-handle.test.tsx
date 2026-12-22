// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ReorderHandle } from './reorder-handle'

afterEach(cleanup)

function renderHandle(index: number) {
  const onMove = vi.fn()
  const onDragStart = vi.fn()
  render(
    <ReorderHandle
      label="Sposta Note"
      index={index}
      total={3}
      movedMessage={(position) => `Posizione ${String(position)}`}
      onMove={onMove}
      onDragStart={onDragStart}
    />,
  )
  const handle = screen.getByRole('button', { name: 'Sposta Note' })
  return { onMove, onDragStart, handle }
}

test.each([
  ['ArrowUp', 0],
  ['ArrowDown', 2],
])('%s moves the row by one', (key, to) => {
  const { onMove, handle } = renderHandle(1)

  fireEvent.keyDown(handle, { key })

  expect(onMove).toHaveBeenCalledWith(to)
})

test.each([
  ['ArrowUp', 0],
  ['ArrowDown', 2],
  ['Enter', 1],
])('%s on row %i moves nothing', (key, index) => {
  const { onMove, handle } = renderHandle(index)

  fireEvent.keyDown(handle, { key })

  expect(onMove).not.toHaveBeenCalled()
})

test('the mouse drags it', () => {
  const { onDragStart, handle } = renderHandle(1)

  fireEvent.dragStart(handle)

  expect(onDragStart).toHaveBeenCalledOnce()
})
