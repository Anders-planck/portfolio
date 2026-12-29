import { expect, test } from 'vitest'

import { createPage } from '../home/home.fixture'
import { pageChaptersRule } from './pagechaptersrule'

const BLOCK = {
  rule: 'page-chapters',
  severity: 'block',
  field: 'chapters',
  locale: null,
}

test('a page with no chapters blocks', () => {
  expect(pageChaptersRule(createPage([]))).toEqual([
    expect.objectContaining(BLOCK),
  ])
})

test('a page whose chapters are all hidden blocks', () => {
  const page = createPage([
    { key: 'lavori', source: 'projects', isVisible: false },
    { key: 'ai', source: 'page', isVisible: false },
  ])

  expect(pageChaptersRule(page)).toEqual([expect.objectContaining(BLOCK)])
})

test('a page with one visible chapter publishes', () => {
  const page = createPage([
    { key: 'lavori', source: 'projects', isVisible: false },
    { key: 'ai', source: 'page' },
  ])

  expect(pageChaptersRule(page)).toEqual([])
})
