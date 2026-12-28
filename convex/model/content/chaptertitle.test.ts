import { expect, test } from 'vitest'

import { createPage } from '../home/home.fixture'
import { toRuleContext } from './rulecontext.fixture'
import { PUBLISH_RULES, runPublishRules } from './rules'

test('an empty Italian chapter title blocks the publish', () => {
  const page = createPage([
    { key: 'hero', source: 'page' },
    { key: 'lavori', source: 'projects' },
  ])
  const emptied = {
    ...page,
    content: page.content.map((record) => ({
      ...record,
      chapters: record.chapters.map((copy) =>
        copy.chapterKey === 'lavori' ? { ...copy, title: '' } : copy,
      ),
    })),
  }

  const findings = runPublishRules([emptied], PUBLISH_RULES, toRuleContext())

  expect(findings).toContainEqual(
    expect.objectContaining({
      rule: 'chapter-title',
      severity: 'block',
      field: 'chapters.lavori.title',
      locale: 'it',
    }),
  )
})
