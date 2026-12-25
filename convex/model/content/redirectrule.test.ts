import { describe, expect, test } from 'vitest'

import { type LivePages, redirectRule } from './redirectrule'
import { toRuleContext } from './rulecontext.fixture'
import type { SiteRedirect } from './sitesettings'
import { toSiteSettingsSnapshot } from './sitesettings.fixture'

const NO_PAGES: LivePages = toRuleContext()

function findRulesWith(pages: LivePages, ...redirects: SiteRedirect[]) {
  return redirectRule(toSiteSettingsSnapshot({ redirects }), pages).map(
    ({ rule, field }) => `${rule} ${field}`,
  )
}

function findRules(...redirects: SiteRedirect[]) {
  return findRulesWith(NO_PAGES, ...redirects)
}

const MOVED: SiteRedirect = {
  from: '/old/:slug',
  to: '/lavori/:slug',
  status: 301,
}

describe('redirect rule', () => {
  test.each(['/:a/:b', '/:a', '/:section/media'])(
    'an old address that starts with a :name would take the CMS too (%s)',
    (from) => {
      expect(findRules({ from, to: '/lavori', status: 301 })).toContain(
        'redirect-reserved redirects.0.from',
      )
    },
  )

  test.each([
    ['/lavori/:slug', '/projects/:slug'],
    ['/old', '/projects/bussola'],
  ])('%s to %s loops through a built-in redirect', (from, to) => {
    expect(findRules({ from, to, status: 301 })).toEqual([
      'redirect-chain redirects.0.to',
    ])
  })

  test('a redirect from an old path to a new one passes', () => {
    expect(findRules(MOVED)).toEqual([])
    expect(findRules({ from: '/old', to: '/', status: 302 })).toEqual([])
  })

  test.each([
    'https://other.test/x',
    '//other.test/x',
    'javascript:run(1)',
    '/a b',
    '/a?x=1',
    '/a#b',
    'lavori',
  ])('the new address %s is refused', (to) => {
    expect(findRules({ from: '/old', to, status: 301 })).toEqual([
      'redirect-address redirects.0.to',
    ])
  })

  test.each(['', '/', '/a//b', '/a/<b>', '/a/:'])(
    'the old address %s is refused',
    (from) => {
      expect(findRules({ from, to: '/new', status: 301 })).toContain(
        'redirect-address redirects.0.from',
      )
    },
  )

  test.each([
    '/cms',
    '/cms/media',
    '/en/about',
    '/it/x',
    '/fr',
    '/de/x',
    '/api/x',
  ])(
    'the CMS, the api and the language prefixes cannot be redirected (%s)',
    (from) => {
      expect(findRules({ from, to: '/new', status: 301 })).toEqual([
        'redirect-reserved redirects.0.from',
      ])
    },
  )

  test('an address taken by an earlier redirect is refused', () => {
    expect(
      findRules(MOVED, { from: '/old/:name', to: '/x', status: 302 }),
    ).toEqual(['redirect-duplicate redirects.1.from'])
  })

  test('a target that uses a :name the old address lacks is refused', () => {
    expect(
      findRules({ from: '/old', to: '/lavori/:slug', status: 301 }),
    ).toEqual(['redirect-param redirects.0.to'])
  })

  test('a chain or a loop is refused', () => {
    expect(
      findRules(MOVED, {
        from: '/lavori/:slug',
        to: '/work/:slug',
        status: 301,
      }),
    ).toEqual(['redirect-chain redirects.0.to'])
    expect(findRules({ from: '/a', to: '/a', status: 301 })).toEqual([
      'redirect-chain redirects.0.to',
    ])
  })

  test('more than 200 redirects are refused', () => {
    const many = Array.from({ length: 201 }, (_, index) => ({
      from: `/old-${String(index)}`,
      to: '/new',
      status: 301 as const,
    }))
    expect(findRules(...many)).toContain('redirect-limit redirects.0.from')
  })
})

describe('redirect rule: an address already taken', () => {
  test.each(['/projects/:slug', '/projects/bussola'])(
    'an address the site always moves is refused (%s)',
    (from) => {
      expect(findRules({ from, to: '/lavori', status: 301 })).toEqual([
        'redirect-duplicate redirects.0.from',
      ])
    },
  )

  test.each([
    ['/percorso', NO_PAGES],
    ['/note', NO_PAGES],
    [
      '/lavori/bussola',
      { ...NO_PAGES, shownProjectKeys: new Set(['bussola']) },
    ],
    [
      '/lavori/compass',
      {
        ...NO_PAGES,
        slugClaims: [
          { kind: 'project', key: 'bussola', locale: 'it', slug: 'compass' },
        ],
      },
    ],
    [
      '/note/review-agenti',
      {
        ...NO_PAGES,
        noteSlugClaims: [{ key: 'review', slug: 'review-agenti' }],
      },
    ],
    ['/lavori/:slug', { ...NO_PAGES, shownProjectKeys: new Set(['bussola']) }],
  ] as const)(
    'an old address a page answers at is refused (%s)',
    (from, pages) => {
      expect(findRulesWith(pages, { from, to: '/', status: 301 })).toEqual([
        'redirect-live redirects.0.from',
      ])
    },
  )

  test('an address a page answers at in another language only is free', () => {
    expect(
      findRulesWith(
        {
          ...NO_PAGES,
          slugClaims: [
            { kind: 'note', key: 'nota', locale: 'en', slug: 'note-en' },
          ],
        },
        { from: '/note/note-en', to: '/note', status: 301 },
      ),
    ).toEqual([])
  })
})
