import { expect, test } from 'vitest'

import { createPage } from '../home/home.fixture'
import { chapterTitleRule } from './chaptertitlerule'

const withoutTitles = (page: ReturnType<typeof createPage>) => ({
  ...page,
  content: page.content.map((record) => ({
    ...record,
    chapters: record.chapters.map((copy) => ({ ...copy, title: ' ' })),
  })),
})

test('a shown chapter with no Italian title is said at its title', () => {
  const page = withoutTitles(
    createPage([{ key: 'lavori', source: 'projects' }]),
  )

  expect(chapterTitleRule(page)).toEqual([
    expect.objectContaining({
      rule: 'chapter-title',
      severity: 'block',
      field: 'chapters.lavori.title',
      locale: 'it',
    }),
  ])
})

test('the hero and a hidden chapter never block on their title', () => {
  const page = withoutTitles(
    createPage([
      { key: 'hero', source: 'profile' },
      { key: 'ai', source: 'page', isVisible: false },
    ]),
  )

  expect(chapterTitleRule(page)).toEqual([])
})

test('an empty title in a translation does not block', () => {
  const page = createPage([{ key: 'lavori', source: 'projects' }])
  const english = withoutTitles(
    createPage([{ key: 'lavori', source: 'projects' }], 'en'),
  )

  expect(
    chapterTitleRule({
      ...page,
      content: [...page.content, ...english.content],
    }),
  ).toEqual([])
})
