// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { profileFindingsQueryOptions } from '../../entities/profile/profile-draft'
import type { DraftFinding } from '../../entities/release/draft-checks'
import { ProfileChecks } from './profile-checks'

afterEach(cleanup)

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
      <ProfileChecks />
    </QueryClientProvider>,
  )
}

test('a finding names the Profile field the way the editor labels it', () => {
  renderChecks([
    FINDING,
    { ...FINDING, field: 'links.0.href', locale: null },
    { ...FINDING, field: 'skills.frontend', locale: null },
  ])

  expect(screen.getByText('Sottotitolo · IT')).toBeDefined()
  expect(screen.getByText('Link social · tutte le lingue')).toBeDefined()
  expect(screen.getByText('Frontend · tutte le lingue')).toBeDefined()
})

test('a draft without findings says the Profile can be published', () => {
  renderChecks([])

  expect(
    screen.getByText('Nessun problema: il profilo si può pubblicare.'),
  ).toBeDefined()
})
