import { QueryClient } from '@tanstack/react-query'
import { isNotFound } from '@tanstack/react-router'
import { expect, test } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import {
  projectQueryOptions,
  type ProjectView,
} from '../../entities/project/project-query-options'
import { loadProjectPage } from './load-project-page'

function toQueryClientWith(project: ProjectView) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(projectQueryOptions('expo', 'it').queryKey, project)
  return queryClient
}

test('the head is the project title and its subtitle when no SEO copy is written', async () => {
  await expect(
    loadProjectPage(toQueryClientWith(READY_PROJECT), 'expo', 'it'),
  ).resolves.toEqual({
    title: 'Expo Mutual TLS · Anders Planck',
    description: 'Un modulo Expo con certificato client.',
    subject: 'Expo Mutual TLS',
    hasOwnTitle: false,
    hasOwnDescription: false,
  })
})

test('written SEO copy replaces them', async () => {
  const project: ProjectView = {
    ...READY_PROJECT,
    seo: {
      title: [{ kind: 'text', text: 'Titolo SEO' }],
      description: [{ kind: 'text', text: 'Descrizione SEO' }],
    },
  }

  await expect(
    loadProjectPage(toQueryClientWith(project), 'expo', 'it'),
  ).resolves.toEqual({
    title: 'Titolo SEO · Anders Planck',
    description: 'Descrizione SEO',
    subject: 'Expo Mutual TLS',
    hasOwnTitle: true,
    hasOwnDescription: true,
  })
})

test('an unknown or hidden project is the 404 page', async () => {
  const error: unknown = await loadProjectPage(
    toQueryClientWith({ status: 'missing' }),
    'expo',
    'it',
  ).catch((caught: unknown) => caught)

  expect(isNotFound(error)).toBe(true)
})
