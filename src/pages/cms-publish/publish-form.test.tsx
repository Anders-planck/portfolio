// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { PublishForm } from './publish-form'

afterEach(cleanup)

function isOff(button: HTMLElement) {
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  )
}

test('publishing now sends the note written', () => {
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={2} onPublish={onPublish} />)

  fireEvent.change(screen.getByLabelText(/Nota della pubblicazione/), {
    target: { value: 'Rivisto il profilo' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(onPublish).toHaveBeenCalledWith({ note: 'Rivisto il profilo' })
})

test('with no document chosen nothing can be sent and it says so', () => {
  render(<PublishForm selectedCount={0} onPublish={vi.fn()} />)

  expect(isOff(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(true)
  expect(isOff(screen.getByRole('button', { name: 'Programma' }))).toBe(true)
  expect(screen.getByText('Scegli almeno un documento.')).toBeDefined()
})

test('scheduling waits for a future time', async () => {
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={1} onPublish={onPublish} />)

  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(onPublish).not.toHaveBeenCalled()
  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
})
