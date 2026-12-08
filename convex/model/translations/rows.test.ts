import { describe, expect, test } from 'vitest'

import { EMPTY_PROJECT_CONTENT_FIELDS } from '../content/project'
import { createProject } from '../home/home.fixture'
import { toTranslationRows, toTranslationTally } from './rows'
import { toTextHash } from './status'

function createTranslatedProject() {
  const project = createProject('bussola', 1)
  project.content.push({
    ...EMPTY_PROJECT_CONTENT_FIELDS,
    locale: 'en',
    title: 'Compass',
  })
  return project
}

describe('toTranslationRows', () => {
  test('follows the Italian fields: written there, shown for the locale as missing or not', () => {
    const rows = toTranslationRows(createTranslatedProject(), 'en', [])
    expect(rows.map(({ field, state }) => [field, state])).toEqual([
      ['title', 'to-review'],
      ['line', 'missing'],
    ])
  })

  test('a field written only in the locale is not a row', () => {
    const project = createProject('bussola', 1)
    project.content = [
      { ...EMPTY_PROJECT_CONTENT_FIELDS, locale: 'it', title: 'Solo titolo' },
      { ...EMPTY_PROJECT_CONTENT_FIELDS, locale: 'en', line: 'Only here' },
    ]
    expect(
      toTranslationRows(project, 'en', []).map(({ field }) => field),
    ).toEqual(['title'])
  })

  test('a mark made for the current texts turns a row to reviewed', () => {
    const rows = toTranslationRows(createTranslatedProject(), 'en', [
      {
        field: 'title',
        sourceHash: toTextHash('Project bussola'),
        textHash: toTextHash('Compass'),
        state: 'reviewed',
      },
    ])
    expect(rows[0]?.state).toBe('reviewed')
  })
})

describe('toTranslationTally', () => {
  test('counts the rows by state', () => {
    expect(
      toTranslationTally([
        { field: 'a', source: '', text: '', state: 'missing' },
        { field: 'b', source: '', text: '', state: 'stale' },
        { field: 'c', source: '', text: '', state: 'stale' },
      ]),
    ).toEqual({ total: 3, missing: 1, toReview: 0, stale: 2, reviewed: 0 })
  })
})
