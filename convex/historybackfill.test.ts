import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import {
  DARK_APPEARANCE_SNAPSHOT,
  insertOldVersions,
} from './oldversions.fixture'
import {
  createAuthBackend,
  saveWrittenProfile,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

async function publishSubtitle(backend: SignedInBackend, subtitle: string) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'it', content: { subtitle } },
    },
  })
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: subtitle,
    requestId: crypto.randomUUID(),
  })
}

function readRows(backend: SignedInBackend) {
  return backend.run(async (ctx) =>
    (await ctx.db.query('versionedDocuments').take(20)).map(
      ({ collection, key, versionCount }) => ({
        collection,
        key,
        versionCount,
      }),
    ),
  )
}

describe('backfill of the versioned documents', () => {
  test('it recreates the missing rows from the versions, in pages, and running it twice changes nothing', async () => {
    const root = createAuthBackend()
    const backend = await signInAsOwner(root)
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Uno')
    await publishSubtitle(backend, 'Due')
    await publishSubtitle(backend, 'Tre')
    // The state of a deployment whose versions predate the table.
    await backend.run(async (ctx) => {
      for (const row of await ctx.db.query('versionedDocuments').take(20)) {
        await ctx.db.delete(row._id)
      }
    })
    expect(await readRows(backend)).toEqual([])

    for (let run = 0; run < 2; run += 1) {
      // One version a page: the run is chained through several pages.
      await backend.mutation(internal.history.backfillVersionedDocuments, {
        pageSize: 1,
      })
      await root.finishAllScheduledFunctions(vi.runAllTimers)
      expect(await readRows(backend)).toEqual([
        { collection: 'profile', key: 'main', versionCount: 4 },
      ])
    }
    const { documents } = await backend.query(api.history.listDocuments, {})
    expect(documents).toHaveLength(1)
  })

  test('an initial version added after the others leaves the row its latest date', async () => {
    const root = createAuthBackend()
    const backend = await signInAsOwner(root)
    await insertOldVersions(backend, [DARK_APPEARANCE_SNAPSHOT], 1000)
    await backend.mutation(internal.history.addInitialVersions, {})

    await backend.mutation(internal.history.backfillVersionedDocuments, {})
    await root.finishAllScheduledFunctions(vi.runAllTimers)

    const { documents } = await backend.query(api.history.listDocuments, {})
    expect(documents).toEqual([
      expect.objectContaining({ versionCount: 2, lastVersionAt: 1000 }),
    ])
  })

  test('it corrects a row that missed the older versions', async () => {
    const root = createAuthBackend()
    const backend = await signInAsOwner(root)
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Uno')
    await publishSubtitle(backend, 'Due')
    await backend.run(async (ctx) => {
      for (const row of await ctx.db.query('versionedDocuments').take(20)) {
        await ctx.db.patch(row._id, { versionCount: 1 })
      }
    })

    await backend.mutation(internal.history.backfillVersionedDocuments, {})
    await root.finishAllScheduledFunctions(vi.runAllTimers)

    expect(await readRows(backend)).toEqual([
      { collection: 'profile', key: 'main', versionCount: 3 },
    ])
  })
})
