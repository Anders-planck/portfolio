// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsOfflineNote } from './cms-offline-note'

afterEach(cleanup)

test('the note says why only while there is no network', () => {
  const { rerender } = render(<CmsOfflineNote isOnline />)
  expect(screen.queryByText(/Senza rete/)).toBeNull()

  rerender(<CmsOfflineNote isOnline={false} />)
  expect(
    screen.getByText(
      'Senza rete non si pubblica e non si chiudono gli accessi: riprova quando torna.',
    ),
  ).toBeDefined()
})
