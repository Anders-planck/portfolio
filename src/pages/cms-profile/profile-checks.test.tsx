// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { profileFindingsQueryOptions } from '../../entities/profile/profile-draft'
import type { DraftFinding } from '../../entities/release/draft-checks'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { ProfileChecksSection } from './profile-checks'

afterEach(cleanup)
runWithoutWebAnimations()

const FINDING: DraftFinding = {
  collection: 'profile',
  key: 'main',
  rule: 'reserved-term',
  severity: 'block',
  field: 'subtitle',
  locale: 'it',
  message: 'This field holds a reserved term',
}

function renderChecks(findings: DraftFinding[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(profileFindingsQueryOptions().queryKey, findings)
  render(
    <QueryClientProvider client={queryClient}>
      <ProfileChecksSection
        isOpen
        onOpen={() => undefined}
        onClose={() => undefined}
        titleBlocks={0}
      />
    </QueryClientProvider>,
  )
}

test('a finding names the Profile field the way the editor labels it', () => {
  renderChecks([
    FINDING,
    { ...FINDING, field: 'links.0.href', locale: null },
    { ...FINDING, field: 'skills.frontend', locale: null },
  ])

  expect(screen.getByText('Nessun avviso, 3 blocchi')).toBeDefined()
  expect(screen.getByText('Sottotitolo · italiano')).toBeDefined()
  expect(screen.getByText('Link social · tutte le lingue')).toBeDefined()
  expect(screen.getByText('Frontend · tutte le lingue')).toBeDefined()
})

test('a draft without findings says the Profile can be published', () => {
  renderChecks([])

  expect(
    screen.getByText('Nessun problema: il profilo si può pubblicare.'),
  ).toBeDefined()
})

test('one of a kind is named in the singular', () => {
  renderChecks([FINDING, { ...FINDING, severity: 'warn' }])

  expect(screen.getByText('Un avviso, un blocco')).toBeDefined()
})

test('nothing is marked as passed while the checks load', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { queryFn: () => new Promise<never>(() => undefined) },
    },
  })
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <ProfileChecksSection
        isOpen={false}
        onOpen={() => undefined}
        onClose={() => undefined}
        titleBlocks={0}
      />
    </QueryClientProvider>,
  )

  expect(container.querySelector('.size-10 svg')).toBeNull()
})
