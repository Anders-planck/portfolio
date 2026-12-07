import { expect, test } from 'vitest'

import type { ProjectRow } from '../../entities/project/project-draft'
import {
  filterRowsByKind,
  toKindsOfRows,
  toSelectionOfChangedRows,
} from './project-rows'

function createRow(overrides: Partial<ProjectRow>): ProjectRow {
  return {
    key: 'sdk',
    title: 'SDK',
    order: 1,
    kind: 'open-source',
    stage: 'production',
    visibility: 'public',
    isHidden: false,
    locales: ['it'],
    publication: 'published',
    revision: 2,
    blockCount: 0,
    warnCount: 0,
    ...overrides,
  }
}

const ROWS = [
  createRow({ key: 'sdk' }),
  createRow({ key: 'pizzeria', kind: 'client', publication: 'changed' }),
  createRow({ key: 'bussola', kind: 'personal', publication: 'draft' }),
  createRow({ key: 'expo' }),
]

test('all keeps every row, a kind keeps its rows in project order', () => {
  expect(filterRowsByKind(ROWS, 'all')).toHaveLength(4)
  expect(filterRowsByKind(ROWS, 'open-source').map((row) => row.key)).toEqual([
    'sdk',
    'expo',
  ])
})

test('the filter offers the kinds the rows have, in the given order', () => {
  expect(
    toKindsOfRows(ROWS, ['work', 'client', 'open-source', 'personal']),
  ).toEqual(['client', 'open-source', 'personal'])
})

test('publishing the changes takes the drafts not live as they are, at their revisions', () => {
  expect(toSelectionOfChangedRows(ROWS)).toEqual([
    { collection: 'project', key: 'pizzeria', revision: 2 },
    { collection: 'project', key: 'bussola', revision: 2 },
  ])
})
