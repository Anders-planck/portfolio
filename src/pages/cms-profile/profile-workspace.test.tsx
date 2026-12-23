// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { ProfileWorkspace } from './profile-workspace'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))
afterEach(cleanup)
runWithoutWebAnimations()

test('a row of "Chi sei" asks for its panel, and a missing CV is marked', () => {
  const onOpen = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileWorkspace
        draft={{
          collection: 'profile',
          revision: 1,
          savedAt: 0,
          fields: {
            name: 'Anders Planck',
            email: 'anders@example.com',
            links: [],
            isAvailable: true,
            skills: { frontend: 'React', backend: '', infra: '' },
          },
          content: {
            statusLabel: '',
            availabilityLabel: '',
            titleLine1: 'Software',
            titleLine2: 'Engineer.',
            subtitle: '',
            contactLabel: '',
            languages: '',
            percorsoTitle: '',
            percorsoLead: '',
            percorsoOpeningIndexLabel: '',
            percorsoClosingIndexLabel: '',
            stats: [],
          },
        }}
        locale="it"
        maxStats={4}
        openSection={null}
        onOpen={onOpen}
        onClose={() => undefined}
        report={{
          onSaveState: () => undefined,
          retryRef: { current: () => undefined },
        }}
        footer={null}
        notice={null}
      />
    </QueryClientProvider>,
  )

  expect(screen.getByText('Nessun CV')).toBeDefined()
  fireEvent.click(screen.getByText('Contatti e link'))
  expect(onOpen).toHaveBeenCalledWith('contacts')
})
