// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import {
  projectChecksQueryOptions,
  type ProjectFinding,
} from '../../entities/project/project-draft'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectChecks } from './project-checks'

afterEach(cleanup)

function renderChecks(findings: ProjectFinding[]) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('expo').queryKey, findings)
  return renderAtPath(
    <ProjectChecks projectKey="expo" />,
    '/cms/progetti/expo',
    queryClient,
  )
}

test('a draft that breaks no rule says it can be published', async () => {
  renderChecks([])

  expect(
    await screen.findByText('Nessun problema: il progetto si può pubblicare.'),
  ).toBeDefined()
})

test('a finding names the field in the owner’s words and the locale', async () => {
  renderChecks([
    {
      collection: 'project',
      key: 'expo',
      rule: 'project-ai-section',
      severity: 'block',
      field: 'aiDev',
      locale: 'en',
      message: 'The AI section is empty',
    },
  ])

  expect(await screen.findByText('AI nello sviluppo · EN')).toBeDefined()
})
