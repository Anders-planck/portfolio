import type { Locale } from '../content/locales'
import type { SnapshotOf } from '../content/snapshot'
import type { LargeNumberStyle } from '../metrics/format'
import {
  type RenderableMetric,
  renderMetricReferences,
} from '../metrics/render'
import type { RenderedText } from './view'

/** The documents Home is made of (published, or a draft in preview). */
export interface HomeSources {
  page: SnapshotOf<'page'> | null
  scene: SnapshotOf<'scene'> | null
  profile: SnapshotOf<'profile'> | null
  projects: readonly SnapshotOf<'project'>[]
  milestones: readonly SnapshotOf<'milestone'>[]
}

/** How Home's prose is rendered: the locales asked for, first one wins. */
export interface HomeRendering {
  /** The page locale, then its fallbacks; never empty. */
  locales: readonly [Locale, ...Locale[]]
  metrics: ReadonlyMap<string, RenderableMetric>
  largeNumberStyle: LargeNumberStyle
}

/**
 * The content of the first asked locale a document has, with that locale
 * (pure). Each document falls back on its own, so an untranslated project
 * shows in Italian on an English page.
 */
export function pickFirstTranslation<Content extends { locale: Locale }>(
  records: readonly Content[],
  locales: readonly Locale[],
): Content | null {
  return (
    locales
      .map((locale) => records.find((record) => record.locale === locale))
      .find((record) => record !== undefined) ?? null
  )
}

/** Renders the metric references of one prose text in the page locale. */
export function renderProse(
  text: string,
  { locales, metrics, largeNumberStyle }: HomeRendering,
): RenderedText {
  return renderMetricReferences(text, metrics, locales[0], largeNumberStyle)
}

/**
 * The asked locales as Home renders them (pure): at least one, each once.
 * The site always sends the page locale and its fallbacks, so anything else
 * is a forged call and throws.
 */
export function toRenderingLocales(
  locales: readonly Locale[],
): HomeRendering['locales'] {
  const [first, ...rest] = locales
  if (first === undefined || new Set(locales).size !== locales.length) {
    throw new Error('Home needs distinct locales, the page locale first')
  }
  return [first, ...rest]
}
