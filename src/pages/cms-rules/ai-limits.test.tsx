// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { AiLimits } from './ai-limits'

afterEach(cleanup)

test('what the assistant may and may not do are two named lists', () => {
  render(<AiLimits />)

  const may = screen.getByRole('list', { name: 'Cosa può fare l’AI' })
  const mayNot = screen.getByRole('list', { name: 'Cosa non può fare' })
  expect(within(may).getByText('Tradurre in bozza')).toBeDefined()
  expect(within(mayNot).getByText('Pubblicare')).toBeDefined()
})
