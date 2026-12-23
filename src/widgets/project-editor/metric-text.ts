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
