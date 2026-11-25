import { expect, test } from 'vitest'

import { toChapterCopies, toDraftEditFromPageEdit } from './page-draft'

const CHAPTER = { scrollShare: 15, isVisible: true, source: 'page' } as const

test('a chapter list edit becomes the fields of the Home page document', () => {
  expect(
    toDraftEditFromPageEdit(
      { fields: { chapters: [{ ...CHAPTER, key: 'ai' }] } },
      'en',
    ),
  ).toEqual({
    collection: 'page',
    key: 'home',
    fields: { chapters: [{ ...CHAPTER, key: 'ai' }] },
  })
})

test('a copy edit becomes the locale edit of the Home page document', () => {
  const chapters = toChapterCopies(
    { chapters: [{ ...CHAPTER, key: 'ai' }] },
    { chapters: [] },
  )
  expect(toDraftEditFromPageEdit({ content: { chapters } }, 'fr')).toEqual({
    collection: 'page',
    key: 'home',
    localeEdit: { locale: 'fr', content: { chapters } },
  })
})

test('every chapter gets its copy in chapter order, an untranslated one empty', () => {
  const copies = toChapterCopies(
    {
      chapters: [
        { ...CHAPTER, key: 'hero' },
        { ...CHAPTER, key: 'ai' },
      ],
    },
    {
      chapters: [
        {
          chapterKey: 'ai',
          eyebrow: 'AI',
          title: 'Rivedo io.',
          body: '',
          points: [],
          ctas: [],
        },
      ],
    },
  )
  expect(copies.map((copy) => [copy.chapterKey, copy.title])).toEqual([
    ['hero', ''],
    ['ai', 'Rivedo io.'],
  ])
})
