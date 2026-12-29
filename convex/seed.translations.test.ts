/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { Locale } from './model/content/locales'
import type { Snapshot } from './model/content/snapshot'
import { toSnapshotFromStored } from './model/content/storedsnapshot'
import { translationCoverageRule } from './model/content/translationrule'
import { toTranslationFields } from './model/translations/fields'
import schema from './schema'
import { publishSeed } from './seed.fixture'
const modules = import.meta.glob('./**/*.ts')

/** A document's texts in one locale, by field path. */
function toTexts(snapshot: Snapshot, locale: Locale) {
  return new Map(
    toTranslationFields(snapshot, locale).map(({ field, text }) => [
      field,
      text,
    ]),
  )
}

/**
 * The review table of the seed's translations (ADR 0006): one row per text
 * the seed publishes, with its Italian source and its copy in every other
 * locale. It follows the seed; what the owner approved is `approved.json`,
 * which no test writes.
 */
function toReviewRows(snapshot: Snapshot) {
  const en = toTexts(snapshot, 'en')
  const fr = toTexts(snapshot, 'fr')
  const de = toTexts(snapshot, 'de')
  // A field blank in Italian is not a text the seed publishes.
  return toTranslationFields(snapshot, 'it')
    .filter(({ text }) => text !== '')
    .map(({ field, text }) => ({
      document: `${snapshot.collection}/${snapshot.key}`,
      field,
      it: text,
      en: en.get(field) ?? '',
      fr: fr.get(field) ?? '',
      de: de.get(field) ?? '',
    }))
}

// The site launches in four languages: everything the seed publishes is
// translated, so no page in en, fr or de falls back to Italian. The review
// table is generated from what the seed publishes: after changing the seed,
// rewrite it with `bunx vitest run convex/seed.translations.test.ts -u`.
test('every document the seed publishes is written in every locale', async () => {
  const backend = convexTest(schema, modules)
  await publishSeed(backend)
  await backend.mutation(internal.seed.publishSeedNote, {})

  const snapshots = await backend.run(async (ctx) => {
    const pointers = await ctx.db.query('publishedPointers').take(200)
    const versions = await Promise.all(
      pointers.map(({ versionId }) => ctx.db.get(versionId)),
    )
    return versions.flatMap((version) =>
      version === null ? [] : [toSnapshotFromStored(version.snapshot)],
    )
  })
  const findings = snapshots.flatMap((snapshot) =>
    translationCoverageRule(snapshot).map(
      ({ field, locale }) =>
        `${snapshot.collection}/${snapshot.key} ${field} ${locale}`,
    ),
  )

  expect(snapshots.map(({ collection }) => collection)).toEqual(
    expect.arrayContaining(['profile', 'project', 'page', 'scene', 'note']),
  )
  expect(findings).toEqual([])
  const table = JSON.stringify(snapshots.flatMap(toReviewRows), null, 2)
  await expect(`${table}\n`).toMatchFileSnapshot('./model/seed/review.json')
})
