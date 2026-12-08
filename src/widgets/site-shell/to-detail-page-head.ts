import { readSeo, type SeoPage } from './read-seo'
import { toPageHead } from './to-page-head'

/** What a project's or note's loader returns for the head. */
interface DetailHeadCopy {
  title: string
  description: string
  /** The page's own title, for the owner's `{title}` template. */
  subject: string
  /** The page writes its own SEO text, which the template never replaces. */
  hasOwnTitle?: boolean
  hasOwnDescription?: boolean
}

/**
 * The head of a project or note page: its own copy (`loaderData`), with the
 * owner's published template for that kind of page laid over what the page
 * does not write itself. Usage in the route: `toDetailPageHead('project', …)`.
 */
export function toDetailPageHead(
  page: Extract<SeoPage, 'project' | 'note'>,
  {
    match,
    matches,
    loaderData,
  }: {
    match: { pathname: string }
    matches: Parameters<typeof readSeo>[0]
    loaderData?: DetailHeadCopy | undefined
  },
) {
  return toPageHead(
    match.pathname,
    () => ({
      title: loaderData?.title ?? '',
      description: loaderData?.description ?? '',
    }),
    {
      seo: readSeo(matches, page, {
        subject: loaderData?.subject ?? '',
        hasOwn: {
          title: loaderData?.hasOwnTitle ?? false,
          description: loaderData?.hasOwnDescription ?? false,
        },
      }),
    },
  )
}
