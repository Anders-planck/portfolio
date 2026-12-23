// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { ActivityPage } from './activity-page'

afterEach(cleanup)

test('an empty log says so', () => {
  render(<ActivityPage rows={[]} releases={new Map()} />)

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
      releases={new Map()}
    />,
  )

  expect(screen.getByText('Accesso')).toBeDefined()
  expect(screen.getByText('Con GitHub')).toBeDefined()
  expect(screen.getByText('Termine riservato aggiunto')).toBeDefined()
})

test('the events are listed day by day', () => {
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  render(
    <ActivityPage
      rows={[now, yesterday, new Date(2026, 0, 2, 9, 0)].map((day) => ({
        at: day.getTime(),
        entry: { kind: 'signed-in' },
      }))}
      releases={new Map()}
    />,
  )

  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual(['Oggi', 'Ieri', '2 gennaio 2026'])
})
