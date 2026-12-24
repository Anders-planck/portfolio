import { expect, test } from 'vitest'

import { CV_ENTRY, SCREENSHOT_ENTRY } from './media.fixture'
import { toMediaDetails, toUsageView } from './to-media-labels'

test('an image shows its size and pixels, a file only its size', () => {
  expect(toMediaDetails(SCREENSHOT_ENTRY)).toBe('240 KB · 1440 × 900')
  expect(toMediaDetails(CV_ENTRY)).toBe('90 KB')
})

test('each usage names the document, the field and whether it is live', () => {
  expect(CV_ENTRY.usages.map(toUsageView)).toEqual([
    { name: 'Profilo', field: 'CV', detail: 'CV · pubblicato' },
  ])
})

test('the share image of a page is named, never by its raw field', () => {
  expect(
    toUsageView({
      collection: 'siteSettings',
      key: 'main',
      field: 'seo.careerPath.ogMediaId',
      title: null,
      locale: 'it',
      state: 'draft',
    }),
  ).toEqual({
    name: 'Percorso',
    field: 'condivisione',
    detail: 'condivisione IT · bozza',
  })
})

test('a use in a scheduled release says when it goes out', () => {
  expect(
    toUsageView({
      collection: 'note',
      key: 'bussola',
      field: 'body',
      title: 'Bussola',
      locale: 'it',
      state: 'scheduled',
      scheduledAt: new Date(2027, 0, 23, 10, 0).getTime(),
    }).detail,
  ).toBe('testo IT · esce il 23 gennaio alle 10:00')
})
