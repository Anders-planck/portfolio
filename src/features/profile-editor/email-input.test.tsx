// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

/* eslint-disable boundaries/dependencies -- The field and the publish rule
   must refuse the same addresses: only a test may read both. */
import { hrefRule } from '../../../convex/model/content/hrefrule'
import { EMPTY_PROFILE_FIELDS } from '../../../convex/model/content/profile'
/* eslint-enable boundaries/dependencies */
import { readFieldInError } from '../../entities/draft/entry-errors'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { EmailInput } from './email-input'

afterEach(cleanup)

const MESSAGE = CMS_MESSAGES.checks.findings['invalid-email']

function renderInput(email = '') {
  const onChange = vi.fn()
  render(<EmailInput email={email} onChange={onChange} />)
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Email' })
  const type = (value: string) => {
    fireEvent.change(input, { target: { value } })
  }
  return { input, type, onChange }
}

test('typing what is no address marks the field and saves nothing', () => {
  const { input, type, onChange } = renderInput()

  type('non-una-mail')

  expect(input.value).toBe('non-una-mail')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText(MESSAGE)).toBeDefined()
  expect(onChange).not.toHaveBeenCalled()
  expect(readFieldInError()).toBe('Email')
})

test.each(['nome@dominio.it', ''])('"%s" is saved unmarked', (value) => {
  const { input, type, onChange } = renderInput('a@b.it')

  type('nome@')
  type(value)

  expect(input.getAttribute('aria-invalid')).not.toBe('true')
  expect(onChange).toHaveBeenLastCalledWith(value)
  expect(readFieldInError()).toBeNull()
})

test.each(['non-una-mail', 'a@b', 'a b@c.it', 'a@b.it', ''])(
  'the field refuses "%s" exactly when publish does',
  (email) => {
    const isRefused =
      hrefRule({
        collection: 'profile',
        key: 'profile',
        fields: { ...EMPTY_PROFILE_FIELDS, email },
        content: [],
      }).length > 0

    const { input } = renderInput(email)

    expect(input.getAttribute('aria-invalid') === 'true').toBe(isRefused)
  },
)
