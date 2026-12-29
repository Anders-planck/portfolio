import { v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { readDraftRevision, readDraftSnapshot } from '../content/drafts'
import type { Locale } from '../content/locales'
import { readPublishedSnapshot } from '../content/pointers'
import { publishSelection } from '../content/releases'
import {
  type DocumentRef,
  type Snapshot,
  toDocumentPath,
} from '../content/snapshot'
import { toFieldChanges } from '../publishing/diff'
import { toTranslationFields } from '../translations/fields'
import { saveTranslation } from '../translations/save'
import { readSeedReviewRows, SEED_TRANSLATED_LOCALES } from './reviewtable'

/**
 * Brings the seed's translations to a deployment published before them
 * (`seed:updateSeedHome`, `seed:updateSeedPages`). It fills only the fields
 * still blank in a locale, so a text the owner wrote is never touched. A field
 * whose Italian no longer matches the seed's is skipped and listed: its
 * translation would say something else. Each text goes through the
 * translation save (`translations/save.ts`), so every limit applies, and the
 * filled documents go out in one release.
 */

export const translationFillValidator = v.object({
  /** `document field locale` of every text written (or, in a dry run, to write). */
  written: v.array(v.string()),
  /** `document field` of every field skipped because its Italian changed. */
  skipped: v.array(v.string()),
})

interface Write {
  field: string
  locale: Locale
  text: string
}

interface DocumentFill {
  document: DocumentRef
  path: string
  writes: Write[]
  skipped: string[]
}

function toTexts(snapshot: Snapshot, locale: Locale) {
  return new Map(
    toTranslationFields(snapshot, locale).map(({ field, text }) => [
      field,
      text,
    ]),
  )
}

function toDocumentFill(snapshot: Snapshot): DocumentFill {
  const path = toDocumentPath(snapshot)
  const italian = toTexts(snapshot, 'it')
  const translated = SEED_TRANSLATED_LOCALES.map((locale) => ({
    locale,
    texts: toTexts(snapshot, locale),
  }))
  const document = { collection: snapshot.collection, key: snapshot.key }
  const fill: DocumentFill = { document, path, writes: [], skipped: [] }
  for (const row of readSeedReviewRows(path)) {
    const blank = translated.filter(({ texts }) => !texts.get(row.field))
    if (blank.length === 0) {
      continue
    }
    if (italian.get(row.field) !== row.it) {
      fill.skipped.push(`${path} ${row.field}`)
      continue
    }
    fill.writes.push(
      ...blank.map(({ locale }) => ({
        field: row.field,
        locale,
        text: row[locale],
      })),
    )
  }
  return fill
}

/**
 * What the fill would write in each of `documents`, plus those with
 * unpublished changes (a fill never publishes the owner's work in progress).
 */
export async function readTranslationFill(
  ctx: QueryCtx,
  documents: readonly DocumentRef[],
) {
  const read = await Promise.all(
    documents.map(async (document) => {
      const [draft, live] = await Promise.all([
        readDraftSnapshot(ctx, document),
        readPublishedSnapshot(ctx, document),
      ])
      return draft === null || live === null ? null : { draft, live }
    }),
  )
  const present = read.flatMap((entry) => entry ?? [])
  return {
    pending: present
      .filter(({ draft, live }) => toFieldChanges(live, draft).length > 0)
      .map(({ draft }) => toDocumentPath(draft)),
    fills: present.map(({ draft }) => toDocumentFill(draft)),
  }
}

export function toFillReport(fills: readonly DocumentFill[]) {
  return {
    written: fills.flatMap(({ path, writes }) =>
      writes.map(({ field, locale }) => `${path} ${field} ${locale}`),
    ),
    skipped: fills.flatMap(({ skipped }) => skipped),
  }
}

/** Saves one document's texts in turn: each save moves its revision. */
async function writeDocumentFill(
  ctx: MutationCtx,
  { document, writes }: DocumentFill,
  now: number,
) {
  let revision = (await readDraftRevision(ctx, document)) ?? 0
  for (const { field, locale, text } of writes) {
    const outcome = await saveTranslation(
      ctx,
      { document, locale, field, text, revision },
      now,
    )
    if (outcome.kind !== 'saved') {
      throw new Error(`The seed translation of ${field} was not saved`)
    }
    revision = outcome.revision
  }
  return { ...document, revision }
}

/** Writes the fill and publishes the documents it touched, in one release. */
export async function writeTranslationFill(
  ctx: MutationCtx,
  fills: readonly DocumentFill[],
  now: number,
) {
  const touched = fills.filter(({ writes }) => writes.length > 0)
  if (touched.length === 0) {
    return
  }
  const selection = await Promise.all(
    touched.map((fill) => writeDocumentFill(ctx, fill, now)),
  )
  const revisions = selection.map(({ revision }) => String(revision)).join(':')
  const outcome = await publishSelection(
    ctx,
    {
      selection,
      note: 'Traduzioni dal seed',
      requestId: `seed:translations:fill:${revisions}`,
    },
    now,
  )
  if (outcome.status !== 'published') {
    throw new Error(
      `The seed translations were not published (${outcome.status})`,
    )
  }
}
