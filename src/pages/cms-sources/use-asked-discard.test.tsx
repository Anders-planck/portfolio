// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { useAskedDiscard } from './use-asked-discard'

afterEach(cleanup)

const COPY = {
  title: 'Scartare?',
  description: 'Si perde.',
  keep: 'Continua',
  confirm: 'Scarta',
}

function Panel({
  isTyped,
  onKeep,
  onClose,
}: {
  isTyped: boolean
  onKeep: (draft: undefined) => void
  onClose: () => void
}) {
  const { cancel, question } = useAskedDiscard({
    isTyped,
    copy: COPY,
    onKeep,
    onClose,
  })
  return (
    <>
      <button type="button" onClick={cancel}>
        Annulla
      </button>
      {question}
    </>
  )
}

function renderPanel(isTyped: boolean) {
  const props = { isTyped, onKeep: vi.fn(), onClose: vi.fn() }
  render(<Panel {...props} />)
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  return props
}

test('with nothing typed «Annulla» drops the draft at once', () => {
  const { onKeep, onClose } = renderPanel(false)

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(onKeep).toHaveBeenCalledWith(undefined)
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('with something typed «Annulla» asks, and keeping changes nothing', async () => {
  const { onKeep, onClose } = renderPanel(true)

  fireEvent.click(await screen.findByRole('button', { name: 'Continua' }))

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  expect(onKeep).not.toHaveBeenCalled()
  expect(onClose).not.toHaveBeenCalled()
})

test('the destructive answer drops the draft and closes', async () => {
  const { onKeep, onClose } = renderPanel(true)

  fireEvent.click(await screen.findByRole('button', { name: 'Scarta' }))

  await waitFor(() => {
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  expect(onKeep).toHaveBeenCalledWith(undefined)
})
