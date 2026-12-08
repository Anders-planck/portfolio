import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'

import {
  type RenderedText,
  toPlainTextFromRenderedText,
} from '../../entities/metric/to-plain-text-from-rendered-text'
import { projectQueryOptions } from '../../entities/project/project-query-options'
import { loadDocumentKey } from '../../entities/site-settings/load-document-key'
import type { Locale } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'

/** What a project page's head says. */
export interface ProjectHeadCopy {
  /** The project's key, which the address may name by its slug in the language. */
  key: string
  title: string
  description: string
  /** The project's title, for the owner's `{title}` template. */
  subject: string
  /** The project writes its own SEO text, which the template never replaces. */
  hasOwnTitle: boolean
  hasOwnDescription: boolean
}

/**
 * For the project loader: the project's page (awaited on the server, so
 * the first paint has it), or the 404 page for an address no shown project
 * has. The address is the project's slug in the page's language or its key
 * (`loadDocumentKey` moves the key to the slug).
 * Returns the head copy: the SEO fields, else the title and subtitle; the
 * owner's published SEO template applies to what the project does not write.
 */
export async function loadProjectPage(
  queryClient: QueryClient,
  slug: string,
  locale: Locale,
  searchStr = '',
): Promise<ProjectHeadCopy> {
  const key = await loadDocumentKey(
    queryClient,
    { kind: 'project', slug, locale },
    searchStr,
  )
  const project = await queryClient.query(projectQueryOptions(key, locale))
  if (project.status === 'missing') {
    return showNotFound()
  }
  const { site, metric } = toMessagesFromLocale(locale)
  const toText = (text: RenderedText) =>
    toPlainTextFromRenderedText(text, metric.unavailable)
  const seoTitle = toText(project.seo.title)
  const seoDescription = toText(project.seo.description)
  const subject = toText(project.title)
  return {
    key,
    title: `${seoTitle === '' ? subject : seoTitle} · ${site.name}`,
    description:
      seoDescription === '' ? toText(project.subtitle) : seoDescription,
    subject,
    hasOwnTitle: seoTitle !== '',
    hasOwnDescription: seoDescription !== '',
  }
}

/** Hands the address to the router's 404 page. */
function showNotFound(): never {
  notFound({ throw: true })
  // `notFound({ throw: true })` always throws; its type does not say so.
  throw new Error('notFound did not throw')
}
