import { DEFAULT_APPEARANCE } from './model/appearance'
import type { Snapshot } from './model/content/snapshot'
import type { SignedInBackend } from './owner.fixture'

/** A theme other than the default, so it differs from the initial version. */
export const DARK_APPEARANCE_SNAPSHOT: Snapshot = {
  collection: 'appearance',
  key: 'site',
  fields: {
    ...DEFAULT_APPEARANCE,
    theme: { ...DEFAULT_APPEARANCE.theme, mode: 'dark' },
  },
  content: [],
}

/**
 * Versions as a publish wrote them before the initial version existed (S-D9),
 * each with its Cronologia row, all at `createdAt`.
 */
export function insertOldVersions(
  backend: SignedInBackend,
  snapshots: readonly Snapshot[],
  createdAt: number,
) {
  return backend.run(async (ctx) => {
    for (const snapshot of snapshots) {
      const { collection, key } = snapshot
      await ctx.db.insert('versions', { collection, key, snapshot, createdAt })
      await ctx.db.insert('versionedDocuments', {
        collection,
        key,
        title: collection,
        versionCount: 1,
        lastVersionAt: createdAt,
      })
    }
  })
}
