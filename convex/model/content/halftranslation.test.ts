import { expect, test } from 'vitest'

import { createProjectSnapshot } from '../projects/projects.fixture'
import { toRuleContext } from './rulecontext.fixture'
import { PUBLISH_RULES, runPublishRules } from './rules'
import type { Snapshot } from './snapshot'

/** `severity rule field` of each finding on the English copy. */
function listEnglishFindings(snapshot: Snapshot) {
  return runPublishRules(
    [snapshot],
    PUBLISH_RULES,
    toRuleContext({ shownProjectKeys: new Set(['expo']) }),
  )
    .filter(({ locale }) => locale === 'en')
    .map(({ severity, rule, field }) => `${severity} ${rule} ${field}`)
}

test('a project online with one English field translated is not blocked, only warned', () => {
  const italian = createProjectSnapshot('expo', {
    content: { aiProduct: 'Riassume i ticket.', aiDev: 'Revisione.' },
  })
  const project: Snapshot = {
    ...italian,
    content: [
      ...italian.content,
      ...createProjectSnapshot('expo', {
        locale: 'en',
        content: { line: '', subtitle: '' },
      }).content,
    ],
  }

  const findings = listEnglishFindings(project)
  expect(findings.filter((finding) => finding.startsWith('block'))).toEqual([])
  expect(findings).toEqual(
    expect.arrayContaining([
      'warn translation-coverage aiProduct',
      'warn translation-coverage aiDev',
    ]),
  )
})

test('a note with only its English summary translated is not blocked, only warned', () => {
  const note: Snapshot = {
    collection: 'note',
    key: 'note-a',
    fields: { slug: 'review-agenti', topic: 'ai', linkedProjectKeys: [] },
    content: [
      {
        locale: 'it',
        title: 'Titolo',
        summary: 'Sintesi.',
        body: 'Testo.',
        seoSlug: '',
      },
      { locale: 'en', title: '', summary: 'Summary.', body: '', seoSlug: '' },
    ],
  }

  const findings = listEnglishFindings(note)
  expect(findings.filter((finding) => finding.startsWith('block'))).toEqual([])
  expect(findings).toContain('warn translation-coverage title')
})
