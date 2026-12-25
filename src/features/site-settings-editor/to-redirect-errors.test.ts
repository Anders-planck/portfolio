import { expect, test } from 'vitest'

import type { DraftFinding } from '../../entities/release/draft-checks'
import { toRedirectErrors } from './to-redirect-errors'

const ROWS = [
  { from: '/a', to: '/b', status: 301 },
  { from: '/c', to: '/d', status: 302 },
] as const

const toFinding = (
  rule: string,
  field: string,
  address: string,
): DraftFinding => ({
  collection: 'siteSettings',
  key: 'site',
  rule,
  field,
  address,
  severity: 'block',
  locale: null,
  message: '',
})

test('a finding is said on the row of its position, from or to', () => {
  expect(
    toRedirectErrors(
      [toFinding('redirect-chain', 'redirects.1.to', '/d')],
      ROWS,
    ),
  ).toEqual([
    null,
    'L’indirizzo nuovo viene a sua volta reindirizzato: scrivi la pagina di arrivo.',
  ])
})

test('a finding on an address no longer written is left out', () => {
  expect(
    toRedirectErrors(
      [toFinding('redirect-live', 'redirects.0.from', '/prima')],
      ROWS,
    ),
  ).toEqual([null, null])
})

test('a rule without words of its own still marks its row', () => {
  expect(
    toRedirectErrors(
      [toFinding('new-rule', 'redirects.0.from', '/a')],
      ROWS,
    )[0],
  ).not.toBeNull()
})
