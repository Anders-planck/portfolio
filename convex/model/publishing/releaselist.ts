import { type Infer, v } from 'convex/values'

import type { Doc } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'
import type { ReleaseFailure } from '../content/releasefailure'
import { collectionValidator } from '../content/snapshot'
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { readVersions } from '../content/versions'
import { toDocumentTitle } from './title'

/** What Pubblica's release list reads: the latest releases. */
export const RELEASE_PAGE_SIZE = 50

export const releaseDocumentValidator = v.object({
  collection: collectionValidator,
  key: v.string(),
  title: v.string(),
})

const releaseEntryFields = {
  releaseId: v.id('releases'),
  /** A rollback is a release of its own (ADR 0003). */
  kind: v.union(v.literal('publish'), v.literal('rollback')),
  note: v.string(),
  /** When it went live, or is or was due. */
  at: v.number(),
  /** The release a rollback restored. */
  restoredReleaseId: v.union(v.id('releases'), v.null()),
  /** The documents a publish carried (empty for a rollback: the whole site). */
  documents: v.array(releaseDocumentValidator),
  warningCount: v.number(),
  /** The release the live site is at now: a rollback to it would change nothing. */
  isCurrent: v.boolean(),
}

/**
 * What failed a release. «file»: a file it swaps was swapped since, newer
 * content too. «trash»: only a media it swaps went to the Cestino.
 */
export const failureCauseValidator = v.union(
  v.literal('rules'),
  v.literal('conflict'),
  v.literal('file'),
  v.literal('trash'),
)

/** A failed release always says what failed it; no other one has a failure. */
export const releaseEntryValidator = v.union(
  v.object({
    ...releaseEntryFields,
    status: v.literal('failed'),
    failure: failureCauseValidator,
  }),
  v.object({
    ...releaseEntryFields,
    status: v.union(v.literal('scheduled'), v.literal('published')),
    failure: v.null(),
  }),
)
export type ReleaseEntry = Infer<typeof releaseEntryValidator>

/** The latest releases, newest first. */
export async function readReleaseList(ctx: QueryCtx): Promise<ReleaseEntry[]> {
  const releases = await ctx.db
    .query('releases')
    .order('desc')
    .take(RELEASE_PAGE_SIZE)
  // The live one is the last to go live, not the last created: a release
  // scheduled early is created early but can apply after a later one.
  const currentId = releases
    .filter((release) => release.status === 'published')
    .reduce<Doc<'releases'> | null>(
      (latest, release) =>
        latest === null || toReleaseTime(release) >= toReleaseTime(latest)
          ? release
          : latest,
      null,
    )?._id
  return Promise.all(
    releases.map((release) =>
      toReleaseEntry(ctx, release, release._id === currentId),
    ),
  )
}

async function toReleaseEntry(
  ctx: QueryCtx,
  release: Doc<'releases'>,
  isCurrent: boolean,
): Promise<ReleaseEntry> {
  const restoredReleaseId =
    release.status === 'published' ? (release.rolledBackFrom ?? null) : null
  const documents =
    restoredReleaseId === null
      ? await readReleaseDocuments(ctx, release.versionIds)
      : []
  const fields = {
    releaseId: release._id,
    kind: restoredReleaseId === null ? 'publish' : 'rollback',
    note: release.note,
    at: toReleaseTime(release),
    restoredReleaseId,
    documents,
    warningCount: release.findings.filter(
      (finding) => finding.severity === 'warn',
    ).length,
    isCurrent,
  } as const
  return release.status === 'failed'
    ? { ...fields, status: 'failed', failure: toFailureCause(release.failure) }
    : { ...fields, status: release.status, failure: null }
}

export function toFailureCause(
  failure: ReleaseFailure,
): Infer<typeof failureCauseValidator> {
  return failure.kind === 'conflict' && failure.mediaIds !== undefined
    ? 'file'
    : failure.kind
}

function toReleaseTime(release: Doc<'releases'>) {
  switch (release.status) {
    // A failed release says when it was due, even if the job ran late.
    case 'scheduled':
    case 'failed':
      return release.scheduledAt
    case 'published':
      return release.publishedAt
  }
}

export async function readReleaseDocuments(
  ctx: QueryCtx,
  versionIds: Doc<'releases'>['versionIds'],
) {
  const versions = await readVersions(ctx, versionIds)
  return versions.map(({ collection, key, snapshot }) => ({
    collection,
    key,
    title: toDocumentTitle(toSnapshotFromStored(snapshot)),
  }))
}
