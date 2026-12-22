import type { QueryCtx } from '../../_generated/server'
import { readDraftSnapshot } from '../content/drafts'
import type { Locale } from '../content/locales'
import { readPublishedSnapshotsOf } from '../content/pointers'
import { SEO_PAGES } from '../content/sitesettings'
import { readMediaStorageSettings } from '../env'
import { readAltRecords } from '../media/alts'
import { toMediaKindFromMime } from '../media/files'
import { SOURCE_LOCALE, toTranslationFields } from '../translations/fields'
import type { AiMode } from './modes'
import type { StartRefusalReason } from './refusals'
import { PAGE_SOURCES, toSitePageCopy } from './sitepagecopy'
import { isModeAllowedAt, toSiteSeoField, toSourceText } from './source'
import type { SuggestionTarget } from './tables'

/**
 * Reading what a run starts from, out of the owner's drafts and media in
 * Convex: nothing else is read (ADR 0006).
 */

export type TargetReading =
  | {
      kind: 'ready'
      before: string
      source: string
    }
  | { kind: 'refused'; reason: StartRefusalReason }

function toTextMap(fields: readonly { field: string; text: string }[]) {
  return new Map(fields.map(({ field, text }) => [field, text]))
}

/** The published words of the page whose SEO text a target names. */
async function readSitePageSource(
  ctx: QueryCtx,
  { field, locale }: { field: string; locale: Locale },
): Promise<string> {
  const page = SEO_PAGES.find((name) => name === toSiteSeoField(field)?.page)
  const source = page === undefined ? undefined : PAGE_SOURCES[page]
  if (page === undefined || source === undefined) {
    return ''
  }
  const published = await readPublishedSnapshotsOf(ctx, source.collection)
  return toSitePageCopy(page, published, locale)
}

async function readFieldTarget(
  ctx: QueryCtx,
  target: Extract<SuggestionTarget, { kind: 'field' }>,
  mode: AiMode,
): Promise<TargetReading> {
  const snapshot = await readDraftSnapshot(ctx, target)
  // A page's SEO is written from the published site; every other run starts
  // from the field itself. The settings have no document until the owner saves
  // one.
  if (target.collection === 'siteSettings') {
    const texts =
      snapshot === null ? [] : toTranslationFields(snapshot, target.locale)
    const italian =
      snapshot === null ? [] : toTranslationFields(snapshot, SOURCE_LOCALE)
    return {
      kind: 'ready',
      before: toTextMap(texts).get(target.field) ?? '',
      source:
        mode === 'seo-title' || mode === 'seo-description'
          ? await readSitePageSource(ctx, target)
          : toSourceText({
              mode,
              field: target.field,
              locale: target.locale,
              texts: toTextMap(texts),
              italianTexts: toTextMap(italian),
            }),
    }
  }
  if (snapshot === null) {
    return { kind: 'refused', reason: 'no-document' }
  }
  // A reserved project's copy never goes to a third party (ADR 0006).
  if (
    snapshot.collection === 'project' &&
    snapshot.fields.visibility === 'reserved'
  ) {
    return { kind: 'refused', reason: 'reserved-project' }
  }
  const texts = toTextMap(toTranslationFields(snapshot, target.locale))
  const source = toSourceText({
    mode,
    field: target.field,
    locale: target.locale,
    texts,
    italianTexts: toTextMap(toTranslationFields(snapshot, SOURCE_LOCALE)),
  })
  return {
    kind: 'ready',
    before: texts.get(target.field) ?? '',
    source,
  }
}

async function readAltTarget(
  ctx: QueryCtx,
  target: Extract<SuggestionTarget, { kind: 'media-alt' }>,
): Promise<TargetReading> {
  const media = await ctx.db.get(target.mediaId)
  if (media === null || toMediaKindFromMime(media.mime) !== 'image') {
    return { kind: 'refused', reason: 'no-document' }
  }
  const storage = readMediaStorageSettings()
  if (storage === null) {
    return { kind: 'refused', reason: 'no-image' }
  }
  const alts = await readAltRecords(ctx, target.mediaId)
  return {
    kind: 'ready',
    before: alts.find(({ locale }) => locale === target.locale)?.alt ?? '',
    source: '',
  }
}

/** What the run for `target` starts from, or why it cannot start. */
export async function readSuggestionTarget(
  ctx: QueryCtx,
  target: SuggestionTarget,
  mode: AiMode,
): Promise<TargetReading> {
  if (!isModeAllowedAt(mode, target)) {
    return { kind: 'refused', reason: 'mode-not-allowed' }
  }
  return target.kind === 'field'
    ? readFieldTarget(ctx, target, mode)
    : readAltTarget(ctx, target)
}

/** `collection/key` or `media/<id>`: every suggestion of a document shares it. */
export function toDocumentPathOfTarget(target: SuggestionTarget): string {
  return target.kind === 'field'
    ? `${target.collection}/${target.key}`
    : `media/${target.mediaId}`
}

export function isSameTarget(
  first: SuggestionTarget,
  second: SuggestionTarget,
): boolean {
  if (first.kind === 'media-alt' && second.kind === 'media-alt') {
    return first.mediaId === second.mediaId && first.locale === second.locale
  }
  return (
    first.kind === 'field' &&
    second.kind === 'field' &&
    first.collection === second.collection &&
    first.key === second.key &&
    first.field === second.field &&
    first.locale === second.locale
  )
}

/**
 * The text now in the place a suggestion is for (null: the document is gone).
 * Accepting and undoing compare it with what the proposal expects, so a text
 * that moved is never overwritten.
 */
export async function readCurrentTargetText(
  ctx: QueryCtx,
  target: SuggestionTarget,
): Promise<string | null> {
  if (target.kind === 'media-alt') {
    const alts = await readAltRecords(ctx, target.mediaId)
    return alts.find(({ locale }) => locale === target.locale)?.alt ?? ''
  }
  const snapshot = await readDraftSnapshot(ctx, target)
  if (snapshot === null) {
    // The settings can be written before they were ever saved.
    return target.collection === 'siteSettings' ? '' : null
  }
  return (
    toTextMap(toTranslationFields(snapshot, target.locale)).get(target.field) ??
    ''
  )
}
