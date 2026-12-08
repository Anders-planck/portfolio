// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { ActivityPage } from './activity-page'

afterEach(cleanup)

test('an empty log says so', () => {
  render(<ActivityPage rows={[]} releaseTimes={new Map()} />)

  expect(screen.getByText('Ancora nessuna attività.')).toBeDefined()
})

test('each event is a row with when it happened and what', () => {
  render(
    <ActivityPage
      rows={[
        { at: Date.UTC(2026, 11, 2, 9, 0), entry: { kind: 'signed-in' } },
        {
          at: Date.UTC(2026, 11, 1, 9, 0),
          entry: { kind: 'reserved-term-added' },
        },
      ]}
      releaseTimes={new Map()}
    />,
  )

  expect(screen.getByText('Accesso al CMS')).toBeDefined()
  expect(screen.getByText('Termine riservato aggiunto')).toBeDefined()
})
