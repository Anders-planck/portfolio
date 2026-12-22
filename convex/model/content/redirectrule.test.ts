import { describe, expect, test } from 'vitest'

import { redirectRule } from './redirectrule'
import type { SiteRedirect } from './sitesettings'
import { toSiteSettingsSnapshot } from './sitesettings.fixture'

function findRules(...redirects: SiteRedirect[]) {
  return redirectRule(toSiteSettingsSnapshot({ redirects })).map(
    ({ rule, field }) => `${rule} ${field}`,
  )
}

const MOVED: SiteRedirect = {
  from: '/projects/:slug',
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
      findRules(MOVED, { from: '/projects/:name', to: '/x', status: 302 }),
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
