import { expect, test } from 'vitest'

import {
  arePageFieldsValid,
  type ChapterFields,
  MAX_PAGE_CHAPTERS,
} from './page'

function createChapter(
  key: string,
  overrides: Partial<ChapterFields> = {},
): ChapterFields {
  return { key, scrollShare: 15, isVisible: true, source: 'page', ...overrides }
}

test('a list of kebab-case anchors with whole shares in range can be saved', () => {
  expect(
    arePageFieldsValid({
      chapters: [createChapter('hero'), createChapter('come-lavoro')],
    }),
  ).toBe(true)
})

test('two chapters with the same anchor cannot be saved', () => {
  expect(
    arePageFieldsValid({
      chapters: [createChapter('hero'), createChapter('hero')],
    }),
  ).toBe(false)
})

test('an anchor that is not kebab case cannot be saved', () => {
  for (const key of ['Hero', 'due parole', '', '-hero']) {
    expect(arePageFieldsValid({ chapters: [createChapter(key)] })).toBe(false)
  }
})

test('a share that is not a whole weight from one to a hundred cannot be saved', () => {
  for (const scrollShare of [0, 101, 12.5]) {
    expect(
      arePageFieldsValid({
        chapters: [createChapter('hero', { scrollShare })],
      }),
    ).toBe(false)
  }
})

test('a page holds at most twelve chapters', () => {
  const chapters = Array.from({ length: MAX_PAGE_CHAPTERS + 1 }, (_, index) =>
    createChapter(`chapter-${String(index)}`),
  )
  expect(arePageFieldsValid({ chapters })).toBe(false)
  expect(arePageFieldsValid({ chapters: chapters.slice(1) })).toBe(true)
})
