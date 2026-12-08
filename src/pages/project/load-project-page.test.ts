import { QueryClient } from '@tanstack/react-query'
import { isNotFound, isRedirect } from '@tanstack/react-router'
import { expect, test } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import {
  projectQueryOptions,
  type ProjectView,
} from '../../entities/project/project-query-options'
import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  siteSettingsQueryOptions,
} from '../../entities/site-settings/site-settings-query-options'
import { loadProjectPage } from './load-project-page'

function toQueryClientWith(
  project: ProjectView,
  settings: SiteSettings = DEFAULT_SITE_SETTINGS,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(projectQueryOptions('expo', 'it').queryKey, project)
  queryClient.setQueryData(projectQueryOptions('expo', 'en').queryKey, project)
  for (const locale of ['it', 'en'] as const) {
    queryClient.setQueryData(
      siteSettingsQueryOptions(locale).queryKey,
      settings,
    )
  }
  return queryClient
}

test('the head is the project title and its subtitle when no SEO copy is written', async () => {
  await expect(
    loadProjectPage(toQueryClientWith(READY_PROJECT), 'expo', 'it'),
  ).resolves.toEqual({
    title: 'Expo Mutual TLS · Anders Planck',
    description: 'Un modulo Expo con certificato client.',
    key: 'expo',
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
    key: 'expo',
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

const SLUGS: SiteSettings = {
  ...DEFAULT_SITE_SETTINGS,
  slugs: [{ kind: 'project', key: 'expo', locale: 'en', slug: 'expo-mtls' }],
}

test('the slug the owner gave the project in a language names it there', async () => {
  const copy = await loadProjectPage(
    toQueryClientWith(READY_PROJECT, SLUGS),
    'expo-mtls',
    'en',
  )
  expect(copy.key).toBe('expo')
})

test('the project’s key moves to the slug it has in the language, query kept', async () => {
  const outcome: unknown = await loadProjectPage(
    toQueryClientWith(READY_PROJECT, SLUGS),
    'expo',
    'en',
    '?a=1',
  ).catch((caught: unknown) => caught)

  expect(isRedirect(outcome)).toBe(true)
  expect(isRedirect(outcome) && outcome.options.href).toBe(
    '/en/lavori/expo-mtls?a=1',
  )
  expect(isRedirect(outcome) && outcome.status).toBe(301)
})
