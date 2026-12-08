import type {
  GlossaryEntry,
  TranslationOverview,
  TranslationRow,
} from './translations-types'

const NO_FIELDS = { total: 0, missing: 0, toReview: 0, stale: 0, reviewed: 0 }

/** A project fully missing in English, half done in French, stale in German. */
export const OVERVIEW: TranslationOverview = [
  {
    collection: 'project',
    key: 'bussola',
    title: 'Bussola',
    cells: [
      { locale: 'it', tally: NO_FIELDS },
      { locale: 'en', tally: { ...NO_FIELDS, total: 2, missing: 2 } },
      {
        locale: 'fr',
        tally: { ...NO_FIELDS, total: 2, missing: 1, reviewed: 1 },
      },
      {
        locale: 'de',
        tally: { ...NO_FIELDS, total: 2, stale: 1, reviewed: 1 },
      },
    ],
  },
]

export const ROWS: TranslationRow[] = [
  { field: 'title', source: 'Bussola', text: '', state: 'missing' },
  {
    field: 'summary',
    source: 'Una bussola per i team',
    text: 'A compass for teams',
    state: 'to-review',
  },
]

export const GLOSSARY: GlossaryEntry[] = [
  { term: 'diff', rule: { kind: 'keep' } },
  {
    term: 'lastra',
    rule: { kind: 'translate', en: 'slab', fr: 'plaque', de: 'Platte' },
  },
]
