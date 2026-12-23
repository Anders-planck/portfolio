import { expect, test } from 'vitest'

import { toAiShareFigures, toPreviewText } from './metric-text'

const METRICS = [
  {
    key: 'agent',
    label: 'Con un agente',
    display: '3',
    figure: { value: 3, total: null },
  },
  {
    key: 'mine',
    label: 'Commit miei',
    display: '3/12',
    figure: { value: 3, total: 12 },
  },
  { key: 'unread', label: 'Senza lettura', display: null, figure: null },
]

test('a reference shows its figure, or stays while there is none', () => {
  expect(toPreviewText('{{m:agent}} su {{m:unread}}', METRICS)).toBe(
    '3 su {{m:unread}}',
  )
})

test('the share needs both readings and counts out of the total', () => {
  expect(
    toAiShareFigures(
      { countMetricKey: 'agent', totalMetricKey: 'mine' },
      METRICS,
    ),
  ).toEqual({ countText: '3', total: 12, ratio: 0.25 })
  expect(
    toAiShareFigures(
      { countMetricKey: 'agent', totalMetricKey: 'unread' },
      METRICS,
    ),
  ).toBeNull()
})
