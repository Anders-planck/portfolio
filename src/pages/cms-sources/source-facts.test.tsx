// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { SourceFacts } from './source-facts'

afterEach(cleanup)

test('each term stands beside its value', () => {
  render(
    <SourceFacts
      facts={[
        { term: 'Tipo', value: 'npm API' },
        { term: 'Nei testi', value: '{{m:sdk}}', isCode: true },
      ]}
    />,
  )

  expect(screen.getByText('Tipo')).toBeDefined()
  expect(screen.getByText('npm API')).toBeDefined()
  expect(screen.getByText('{{m:sdk}}')).toBeDefined()
})
