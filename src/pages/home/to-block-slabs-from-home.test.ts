import { expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import type { RenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import { toBlockSlabsFromHome } from './to-block-slabs-from-home'

function toText(text: RenderedText) {
  return text.map((part) => ('text' in part ? part.text : '')).join('')
}

test('the projects chapter becomes the slabs, each a link to its project', () => {
  expect(toBlockSlabsFromHome(READY_HOME.chapters, 'it', toText)).toEqual([
    {
      key: 'sdk',
      href: '/lavori/sdk',
      title: 'SDK e-receipts',
      line: '8.489 download',
      year: 2026,
      colorToken: 'blue',
    },
  ])
})

test('the links follow the locale', () => {
  expect(toBlockSlabsFromHome(READY_HOME.chapters, 'en', toText)[0]?.href).toBe(
    '/en/lavori/sdk',
  )
})

test('a Home without a projects chapter has no slabs', () => {
  expect(
    toBlockSlabsFromHome(
      READY_HOME.chapters.filter(({ section }) => section.kind !== 'projects'),
      'it',
      toText,
    ),
  ).toEqual([])
})
