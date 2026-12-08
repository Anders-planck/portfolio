import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'

import {
  type RenderedText,
  toPlainTextFromRenderedText,
} from '../../entities/metric/to-plain-text-from-rendered-text'
import { projectQueryOptions } from '../../entities/project/project-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'

/** What a project page's head says. */
export interface ProjectHeadCopy {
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
 * the first paint has it), or the 404 page for a key no shown project has.
 * Returns the head copy: the SEO fields, else the title and subtitle; the
 * owner's published SEO template applies to what the project does not write.
 */
export async function loadProjectPage(
  queryClient: QueryClient,
  key: string,
  locale: Locale,
): Promise<ProjectHeadCopy> {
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
