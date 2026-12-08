import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'

import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import {
  type AddressKind,
  toDocumentFromAddress,
  toPathOfDocument,
} from './localized-address'
import {
  DEFAULT_SITE_SETTINGS,
  siteSettingsQueryOptions,
} from './site-settings-query-options'

/**
 * For a project's or note's loader: the key of the document an address
 * names. The address can be the slug the owner gave the document in the
 * page's language (resolution 19) or its key; the key of a document that
 * has its own slug there is moved to it with a 301, query string kept, so
 * each page has one address per language. The published slugs are extra:
 * if they cannot be read, the address is the key.
 */
export async function loadDocumentKey(
  queryClient: QueryClient,
  target: { kind: AddressKind; slug: string; locale: Locale },
  searchStr: string,
): Promise<string> {
  const { slugs, retiredSlugs } = await queryClient
    .query(siteSettingsQueryOptions(target.locale))
    .catch(() => DEFAULT_SITE_SETTINGS)
  const { key, canonicalSlug } = toDocumentFromAddress(
    slugs,
    target,
    retiredSlugs,
  )
  if (canonicalSlug !== target.slug) {
    // `throw: true` makes the router throw its own redirect object.
    redirect({
      href: `${toPathnameInLocale(
        toPathOfDocument(slugs, { kind: target.kind, key }, target.locale),
        target.locale,
      )}${searchStr}`,
      statusCode: 301,
      throw: true,
    })
  }
  return key
}
