import type { Locale } from '../content/locales'
import type { ProjectAiShare } from '../content/project'
import type { HomeRendering } from '../home/sources'
import type { RenderedText } from '../home/view'
import {
  formatMetricFigure,
  type LargeNumberStyle,
  type MetricFigure,
} from '../metrics/format'
import { toTotalFigure } from '../metrics/render'
import type { AiShare } from './view'

/**
 * The share of one figure over the total of another, written as the page
 * writes them; null if the parts cannot make a share. The CMS preview uses it
 * too, so it shows what the page will.
 */
export function toShareFigures(
  counted: MetricFigure,
  whole: MetricFigure,
  locale: Locale,
  largeNumberStyle: LargeNumberStyle,
): Omit<AiShare, 'label'> | null {
  const count = counted.value
  const total = toTotalFigure(whole).value
  if (total <= 0 || count > total) {
    return null
  }
  return {
    count: formatMetricFigure(counted, 'count', locale, largeNumberStyle),
    total: formatMetricFigure(
      { value: total, total: null },
      'count',
      locale,
      'exact',
    ),
    ratio: count / total,
  }
}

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
  const share = toShareFigures(
    counted.reading.figure,
    whole.reading.figure,
    locales[0],
    largeNumberStyle,
  )
  return share && { label, ...share }
}
