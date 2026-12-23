// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { RemoveButton } from './remove-button'

afterEach(cleanup)

test('the button is named by its label and removes on click', () => {
  const onClick = vi.fn()
  render(<RemoveButton label="Togli la riga" onClick={onClick} />)

  fireEvent.click(screen.getByRole('button', { name: 'Togli la riga' }))

  expect(onClick).toHaveBeenCalledOnce()
})
