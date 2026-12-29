// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsOfflineNote } from './cms-offline-note'

afterEach(cleanup)

test('the note says why only while there is no network', () => {
  const { rerender } = render(<CmsOfflineNote isOnline action="publish" />)
  expect(screen.queryByText(/Senza rete/)).toBeNull()

  rerender(<CmsOfflineNote isOnline={false} action="publish" />)
  expect(
    screen.getByText('Senza rete non si pubblica: riprova quando torna.'),
  ).toBeDefined()
})

test('each note speaks only of the button beside it', () => {
  render(
    <>
      <CmsOfflineNote isOnline={false} action="sessions" />
      <CmsOfflineNote isOnline={false} action="signOut" />
    </>,
  )

  expect(
    screen.getByText(
      'Senza rete non si chiudono gli accessi: riprova quando torna.',
    ),
  ).toBeDefined()
  expect(screen.getByText('Senza rete non si esce.')).toBeDefined()
})
