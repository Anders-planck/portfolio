import { expect, test } from 'vitest'

import { api, internal } from './_generated/api'
import { DEFAULT_APPEARANCE } from './model/appearance'
import { EMPTY_SITE_SETTINGS_FIELDS } from './model/content/sitesettings'
import type { Snapshot } from './model/content/snapshot'
import {
  DARK_APPEARANCE_SNAPSHOT,
  insertOldVersions,
} from './oldversions.fixture'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'

/**
 * Documents published before the initial version existed get it (S-D9): the
 * state before their first publish becomes their oldest version, so that
 * publish can be undone too. A document whose first version is that state
 * already gets none.
 */

const PUBLISHED_AT = 1000
const SETTINGS_SNAPSHOT: Snapshot = {
  collection: 'siteSettings',
  key: 'site',
  fields: EMPTY_SITE_SETTINGS_FIELDS,
  content: [],
}

function insertDocuments(backend: SignedInBackend) {
  return insertOldVersions(
    backend,
    [DARK_APPEARANCE_SNAPSHOT, SETTINGS_SNAPSHOT],
    PUBLISHED_AT,
  )
}

test('the migration gives every published document its initial version, once', async () => {
  const backend = await createOwnerBackend()
  await insertDocuments(backend)

  const first = await backend.mutation(internal.history.addInitialVersions, {})
  const second = await backend.mutation(internal.history.addInitialVersions, {})

  expect(first).toEqual({ added: 1 })
  expect(second).toEqual({ added: 0 })
  const appearance = await backend.query(api.history.listVersions, {
    collection: 'appearance',
    key: 'site',
  })
  expect(
    appearance.versions.map(({ kind, createdAt }) => ({ kind, createdAt })),
  ).toEqual([
    { kind: 'published', createdAt: PUBLISHED_AT },
    { kind: 'initial', createdAt: PUBLISHED_AT - 1 },
  ])
  const settings = await backend.query(api.history.listVersions, {
    collection: 'siteSettings',
    key: 'site',
  })
  expect(settings.versions).toHaveLength(1)
  const { documents } = await backend.query(api.history.listDocuments, {})
  expect(documents).toHaveLength(2)
  expect(documents).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        collection: 'appearance',
        versionCount: 2,
        lastVersionAt: PUBLISHED_AT,
      }),
      expect.objectContaining({ collection: 'siteSettings', versionCount: 1 }),
    ]),
  )
})

test('restoring the initial version puts the defaults back in the draft', async () => {
  const backend = await createOwnerBackend()
  await insertDocuments(backend)
  await backend.mutation(internal.history.addInitialVersions, {})
  const { versions } = await backend.query(api.history.listVersions, {
    collection: 'appearance',
    key: 'site',
  })
  const initial = versions.find(({ kind }) => kind === 'initial')
  if (initial === undefined) {
    throw new Error('Expected the initial version')
  }

  await backend.mutation(api.history.restore, {
    versionId: initial.versionId,
  })

  const draft = await backend.query(api.content.getEditableDraft, {
    collection: 'appearance',
    key: 'site',
    locale: 'it',
  })
  expect(draft.fields).toEqual(DEFAULT_APPEARANCE)
})
