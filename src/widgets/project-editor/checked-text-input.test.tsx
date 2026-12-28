// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { isSafeHref } from '../../shared/router/is-safe-href'
import { CheckedTextInput } from './checked-text-input'

afterEach(cleanup)

function renderInput(held: Record<string, string> = {}) {
  const onAccept = vi.fn()
  const onHold = vi.fn()
  render(
    <CheckedTextInput
      field="links.repo"
      label="Repository"
      value="https://github.com/a"
      isAccepted={(text) => text.startsWith('https://')}
      refusal="Non si apre."
      onAccept={onAccept}
      held={held}
      onHold={onHold}
    />,
  )
  return { onAccept, onHold }
}

test('refused text is held, never handed on to be saved', () => {
  const { onAccept, onHold } = renderInput()

  fireEvent.change(screen.getByLabelText('Repository'), {
    target: { value: 'javascript:x' },
  })

  expect(onHold).toHaveBeenCalledExactlyOnceWith('links.repo', 'javascript:x')
  expect(onAccept).not.toHaveBeenCalled()
})

test('held text shows in the field, marked with why', () => {
  renderInput({ 'links.repo': 'javascript:x' })

  const input = screen.getByLabelText('Repository')
  expect((input as HTMLInputElement).value).toBe('javascript:x')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText('Non si apre.')).not.toHaveLength(0)
})

test('accepted or empty text lets the hold go and is saved', () => {
  const { onAccept, onHold } = renderInput({ 'links.repo': 'javascript:x' })

  fireEvent.change(screen.getByLabelText('Repository'), {
    target: { value: '' },
  })

  expect(onHold).toHaveBeenCalledExactlyOnceWith('links.repo', null)
  expect(onAccept).toHaveBeenCalledExactlyOnceWith('')
})

test('the link placeholders show addresses that open', () => {
  const { linkRepoPlaceholder, linkNpmPlaceholder } =
    CMS_PROJECT_MESSAGES.fields
  for (const placeholder of [linkRepoPlaceholder, linkNpmPlaceholder]) {
    expect(isSafeHref(placeholder)).toBe(true)
  }
})
