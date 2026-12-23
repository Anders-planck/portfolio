import type { ProjectFields } from '../../entities/project/project-draft'
import type { MetricChoice } from './project-tab-props'

const REFERENCE = /\{\{m:([a-z0-9-]+)\}\}/g

/** The reference a text writes to take a metric's figure. */
export function toMetricReference(key: string): string {
  return `{{m:${key}}}`
}

/** A text as the preview shows it: each reference with its figure, if read. */
export function toPreviewText(
  text: string,
  metrics: readonly MetricChoice[],
): string {
  return text.replace(
    REFERENCE,
    (reference, key: string) =>
      metrics.find((metric) => metric.key === key)?.display ?? reference,
  )
}

export interface AiShareFigures {
  countText: string
  total: number
  ratio: number
}

/** The share the page computes, or null without both readings (DATA-03). */
export function toAiShareFigures(
  { countMetricKey, totalMetricKey }: ProjectFields['aiShare'],
  metrics: readonly MetricChoice[],
): AiShareFigures | null {
  const counted = metrics.find(({ key }) => key === countMetricKey)
  const whole = metrics.find(({ key }) => key === totalMetricKey)
  if (!counted?.figure || !whole?.figure) {
    return null
  }
  const count = counted.figure.value
  const total = whole.figure.total ?? whole.figure.value
  return total <= 0 || count > total
    ? null
    : {
        countText: counted.display ?? String(count),
        total,
        ratio: count / total,
      }
}
