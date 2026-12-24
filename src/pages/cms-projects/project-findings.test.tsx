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

test('each finding says what is wrong, then its language by name', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectFindingsQueryOptions('nuovo').queryKey, [
    {
      rule: 'translation-coverage',
      severity: 'warn',
      collection: 'project',
      key: 'nuovo',
      locale: 'de',
      field: 'title',
      message: '',
    },
    {
      rule: 'project-title',
      severity: 'block',
      collection: 'project',
      key: 'nuovo',
      locale: 'it',
      field: 'title',
      message: '',
    },
  ])
  renderAtPath(
    <ProjectFindings projectKey="nuovo" />,
    '/cms/progetti',
    queryClient,
  )

  expect(await screen.findByText('Manca la traduzione.')).toBeDefined()
  expect(screen.getByText('tedesco')).toBeDefined()
  // A sentence of its own, ended as the others.
  expect(screen.getByText('Manca il titolo.')).toBeDefined()
  expect(screen.getByText('italiano')).toBeDefined()
})
