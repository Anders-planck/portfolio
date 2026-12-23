import { expect, test } from 'vitest'

import { CV_ENTRY, SCREENSHOT_ENTRY } from '../../entities/media/media.fixture'
import {
  toAltStatus,
  toMediaDetails,
  toUsageSummary,
  toUsageView,
} from './to-media-row-view'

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

test('a row names the first place and counts the others', () => {
  const note = {
    collection: 'note' as const,
    field: 'body',
    title: null,
    locale: 'it' as const,
    state: 'draft' as const,
  }
  const first = { ...note, key: 'uno' }

  expect(toUsageSummary([])).toBe('Non usato')
  // A draft and its live version are one place.
  expect(toUsageSummary([first, { ...first, state: 'live' }])).toBe(
    'Nota uno · testo',
  )
  expect(toUsageSummary([first, { ...note, key: 'due' }])).toBe(
    'Nota uno · testo e un altro uso',
  )
  expect(
    toUsageSummary([first, { ...note, key: 'due' }, { ...note, key: 'tre' }]),
  ).toBe('Nota uno · testo e altri 2 usi')
  expect(toUsageSummary([{ ...first, title: 'Una figura' }])).toBe(
    'Una figura · testo',
  )
})

test('the languages without alt are named, Italian by its name', () => {
  expect(toAltStatus(SCREENSHOT_ENTRY)).toEqual({
    tone: 'err',
    label: 'Manca: EN, FR, DE',
  })
  expect(
    toAltStatus({ ...SCREENSHOT_ENTRY, missingAltLocales: ['it'] }).label,
  ).toBe('Manca: italiano')
})

test('alt in every locale is complete, unless some is still to review', () => {
  const alts = (['it', 'en', 'fr', 'de'] as const).map((locale) => ({
    locale,
    alt: 'Chat',
    reviewState: 'reviewed' as const,
  }))
  const complete = { ...SCREENSHOT_ENTRY, alts, missingAltLocales: [] }

  expect(toAltStatus(complete)).toEqual({ tone: 'ok', label: 'Completo' })
  expect(
    toAltStatus({
      ...complete,
      alts: alts.map((record) =>
        record.locale === 'fr'
          ? { ...record, reviewState: 'to-review' as const }
          : record,
      ),
    }),
  ).toEqual({ tone: 'warn', label: 'Da rivedere: FR' })
})

test('a file needs no alt text', () => {
  expect(toAltStatus(CV_ENTRY)).toEqual({
    tone: 'muted',
    label: 'Alt non serve',
  })
})
