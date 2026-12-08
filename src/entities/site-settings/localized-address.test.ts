import { describe, expect, test } from 'vitest'

import {
  type LocalizedSlugs,
  toDocumentFromAddress,
  toPathnameOfPageInLocale,
  toPathOfDocument,
} from './localized-address'

const SLUGS: LocalizedSlugs = [
  { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
  { kind: 'project', key: 'bussola', locale: 'fr', slug: 'boussola' },
  { kind: 'note', key: 'primo', locale: 'en', slug: 'first' },
]

describe('localized address', () => {
  test('a document keeps its key where no address was given', () => {
    const project = { kind: 'project', key: 'bussola' } as const
    expect(toPathOfDocument(SLUGS, project, 'it')).toBe('/lavori/bussola')
    expect(toPathOfDocument(SLUGS, project, 'de')).toBe('/lavori/bussola')
    expect(toPathOfDocument(SLUGS, project, 'en')).toBe('/lavori/compass')
    expect(toPathOfDocument(SLUGS, { kind: 'note', key: 'primo' }, 'en')).toBe(
      '/note/first',
    )
  })

  test('an address names its document, and says which slug is canonical', () => {
    const resolve = (
      kind: 'project' | 'note',
      slug: string,
      locale: 'it' | 'en' | 'fr' | 'de',
    ) => toDocumentFromAddress(SLUGS, { kind, slug, locale })
    expect(resolve('project', 'compass', 'en')).toEqual({
      key: 'bussola',
      canonicalSlug: 'compass',
    })
    expect(resolve('project', 'bussola', 'en')).toEqual({
      key: 'bussola',
      canonicalSlug: 'compass',
    })
    expect(resolve('project', 'bussola', 'de')).toEqual({
      key: 'bussola',
      canonicalSlug: 'bussola',
    })
    // The same words in another kind or language name nothing.
    expect(resolve('note', 'compass', 'en')).toEqual({
      key: 'compass',
      canonicalSlug: 'compass',
    })
    expect(resolve('project', 'compass', 'fr')).toEqual({
      key: 'compass',
      canonicalSlug: 'compass',
    })
  })

  test('the same page in another language takes its address there', () => {
    expect(toPathnameOfPageInLocale(SLUGS, '/en/lavori/compass', 'fr')).toBe(
      '/fr/lavori/boussola',
    )
    expect(toPathnameOfPageInLocale(SLUGS, '/en/lavori/compass', 'it')).toBe(
      '/lavori/bussola',
    )
    expect(toPathnameOfPageInLocale(SLUGS, '/lavori/bussola', 'en')).toBe(
      '/en/lavori/compass',
    )
    expect(toPathnameOfPageInLocale(SLUGS, '/lavori/bussola', 'de')).toBe(
      '/de/lavori/bussola',
    )
  })

  test('other pages keep their path', () => {
    expect(toPathnameOfPageInLocale(SLUGS, '/en/lavori', 'fr')).toBe(
      '/fr/lavori',
    )
    expect(toPathnameOfPageInLocale(SLUGS, '/', 'en')).toBe('/en')
    expect(toPathnameOfPageInLocale(SLUGS, '/lavori/%E0%A4', 'en')).toBe(
      '/en/lavori/%E0%A4',
    )
  })

  test('an address a document had before names it, and its canonical one is the current', () => {
    const retired: LocalizedSlugs = [
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'old-compass' },
    ]
    expect(
      toDocumentFromAddress(
        SLUGS,
        { kind: 'project', slug: 'old-compass', locale: 'en' },
        retired,
      ),
    ).toEqual({ key: 'bussola', canonicalSlug: 'compass' })
  })

  test('a retired address in another language or kind names nothing', () => {
    const retired: LocalizedSlugs = [
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'old-compass' },
    ]
    expect(
      toDocumentFromAddress(
        SLUGS,
        { kind: 'note', slug: 'old-compass', locale: 'en' },
        retired,
      ),
    ).toEqual({ key: 'old-compass', canonicalSlug: 'old-compass' })
  })
})
