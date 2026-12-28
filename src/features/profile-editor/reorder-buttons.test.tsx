// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ReorderButtons } from './reorder-buttons'

afterEach(cleanup)

test('a row moves past its neighbour and stops at the end', () => {
  const onChange = vi.fn()
  render(
    <ReorderButtons
      items={['a', 'b']}
      index={0}
      upLabel="Su"
      downLabel="Giù"
      onChange={onChange}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Su' }))
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Giù' }))
  expect(onChange).toHaveBeenCalledWith(['b', 'a'], 1)
})
