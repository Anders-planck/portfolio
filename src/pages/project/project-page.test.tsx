// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import { projectQueryOptions } from '../../entities/project/project-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectPage } from './project-page'

afterEach(cleanup)

test('the page shows the project the loader put in the query', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    projectQueryOptions('expo', 'it').queryKey,
    READY_PROJECT,
  )

  renderAtPath(<ProjectPage projectKey="expo" />, '/lavori/expo', queryClient)

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Expo Mutual TLS' }),
  ).toBeDefined()
})
