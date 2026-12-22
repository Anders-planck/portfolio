import { describe, expect, test } from 'vitest'

import type { HomeRendering } from '../home/sources'
import type { RenderableMetric } from '../metrics/render'
import { toAiShare } from './aishare'
import { toProjectPage } from './compose'
import {
  createProjectSnapshot,
  ITALIAN_PROJECT_RENDERING,
} from './projects.fixture'

const verified = (value: number, total: number | null = null) =>
  ({
    format: total === null ? 'count' : 'count-of-total',
    reading: { figure: { value, total }, verifiedAt: 0 },
  }) satisfies RenderableMetric

const rendering: HomeRendering = {
  ...ITALIAN_PROJECT_RENDERING,
  metrics: new Map<string, RenderableMetric>([
    ['agent', verified(213)],
    ['all', verified(1203)],
    ['mine', verified(31, 31)],
    ['none', verified(0)],
    ['unread', { format: 'count', reading: null }],
  ]),
}

const shareOf = (countMetricKey: string, totalMetricKey: string) =>
  toAiShare({ countMetricKey, totalMetricKey }, [], rendering)

describe('AI share', () => {
  test('is the count over the total, written as the metrics are', () => {
    expect(shareOf('agent', 'all')).toEqual({
      label: [],
      count: '213',
      total: '1.203',
      ratio: 213 / 1203,
    })
  })

  test('takes what a "mine of all" metric is out of as the total', () => {
    expect(shareOf('none', 'mine')).toMatchObject({ count: '0', total: '31' })
  })

  test.each([
    ['unread', 'all'],
    ['agent', 'unread'],
    ['', ''],
    ['agent', 'gone'],
    ['agent', 'none'],
    ['all', 'agent'],
  ])('is hidden for "%s" over "%s"', (count, total) => {
    expect(shareOf(count, total)).toBeNull()
  })

  test('the paragraph and the bar show the same two numbers', () => {
    const page = toProjectPage(
      [
        createProjectSnapshot('leco', {
          fields: {
            aiShare: { countMetricKey: 'agent', totalMetricKey: 'all' },
          },
          content: { aiDev: '{{m:agent}} commit su {{m:all}}' },
        }),
      ],
      'leco',
      rendering,
    )
    if (page.status !== 'ready') {
      throw new Error('Expected a ready project page')
    }

    const paragraph = page.aiDev.map((part) =>
      'text' in part ? part.text : '',
    )
    expect(paragraph.join('')).toBe(
      `${String(page.aiShare?.count)} commit su ${String(page.aiShare?.total)}`,
    )
  })
})
