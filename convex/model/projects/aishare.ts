import type { ProjectAiShare } from '../content/project'
import type { HomeRendering } from '../home/sources'
import type { RenderedText } from '../home/view'
import { formatMetricFigure } from '../metrics/format'
import { toTotalFigure } from '../metrics/render'
import type { AiShare } from './view'

/**
 * The share of work made with an agent (pure): the count of one metric over
 * the total of the other, written like a `{{m:key}}` and a
 * `{{m:key:total}}` in prose, so the bar and the paragraph agree. Null unless
 * both have a verified reading: never a guessed percentage (DATA-03).
 */
export function toAiShare(
  { countMetricKey, totalMetricKey }: ProjectAiShare,
  label: RenderedText,
  { locales, metrics, largeNumberStyle }: HomeRendering,
): AiShare | null {
  const counted = metrics.get(countMetricKey)
  const whole = metrics.get(totalMetricKey)
  if (counted?.reading == null || whole?.reading == null) {
    return null
  }
  const count = counted.reading.figure.value
  const total = toTotalFigure(whole.reading.figure).value
  if (total <= 0 || count > total) {
    return null
  }
  return {
    label,
    count: formatMetricFigure(
      counted.reading.figure,
      'count',
      locales[0],
      largeNumberStyle,
    ),
    total: formatMetricFigure(
      { value: total, total: null },
      'count',
      locales[0],
      'exact',
    ),
    ratio: count / total,
  }
}
