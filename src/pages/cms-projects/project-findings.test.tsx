// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import {
  ProjectFindings,
  projectFindingsQueryOptions,
} from './project-findings'

afterEach(cleanup)

test('a project with nothing to fix says so', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectFindingsQueryOptions('sdk').queryKey, [])
  renderAtPath(
    <ProjectFindings projectKey="sdk" />,
    '/cms/progetti',
    queryClient,
  )

  expect(await screen.findByText('Nessun problema')).toBeDefined()
})
