// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { LocaleSwitch } from './locale-switch'

afterEach(cleanup)
runWithoutWebAnimations()

test('a language is chosen by name', () => {
  const onChange = vi.fn()
  render(<LocaleSwitch locale="it" isDisabled={false} onChange={onChange} />)

  fireEvent.click(screen.getByRole('radio', { name: 'EN' }))

  expect(onChange).toHaveBeenCalledWith('en')
})
