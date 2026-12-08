import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { findNote, readNoteDraft, readNoteDrafts } from '../notes/drafts'
import {
  appearanceDraftEditValidator,
  findAppearanceDraft,
  readAppearanceDraftSnapshot,
  saveAppearanceDraftEdit,
} from './appearancedraft'
import type { Locale } from './locales'
import {
  findMilestoneDraft,
  milestoneDraftEditValidator,
  readMilestoneDraftSnapshot,
  saveMilestoneDraftEdit,
} from './milestonedraft'
import {
  findPageDraft,
  pageDraftEditValidator,
  readPageDraftSnapshot,
  savePageDraftEdit,
} from './pagedraft'
import {
  findProfileDraft,
  profileDraftEditValidator,
  readProfileDraftSnapshot,
  saveProfileDraftEdit,
} from './profiledraft'
import {
  findProjectDraft,
  projectDraftEditValidator,
  readProjectDraftSnapshot,
  saveProjectDraftEdit,
} from './projectdraft'
import {
  findSceneDraft,
  readSceneDraftSnapshot,
  saveSceneDraftEdit,
  sceneDraftEditValidator,
} from './scenedraft'
import {
  findSiteSettingsDraft,
  readSiteSettingsDraftSnapshot,
  saveSiteSettingsDraftEdit,
  siteSettingsDraftEditValidator,
} from './sitesettingsdraft'
import {
  type DocumentRef,
  localizedDocumentValidator,
  type Snapshot,
  type SnapshotOf,
  toLocalizedDocumentFromSnapshot,
} from './snapshot'

/**
 * Drafts of every collection: the one entry point the content store writes
 * and reads them through; each collection keeps its tables in its own
 * module (`profiledraft.ts`, `pagedraft.ts`, …).
 */

/** A live-save edit to one document, tagged with its collection. */
export const draftEditValidator = v.union(
  profileDraftEditValidator,
  pageDraftEditValidator,
  sceneDraftEditValidator,
  projectDraftEditValidator,
  milestoneDraftEditValidator,
  appearanceDraftEditValidator,
  siteSettingsDraftEditValidator,
)
export type DraftEdit = Infer<typeof draftEditValidator>

/** Applies a live-save edit to the draft, creating the document if needed. */
export function saveDraftEdit(
  ctx: MutationCtx,
  edit: DraftEdit,
  savedAt: number,
): Promise<{ revision: number }> {
  switch (edit.collection) {
    case 'profile':
      return saveProfileDraftEdit(ctx, edit, savedAt)
    case 'page':
      return savePageDraftEdit(ctx, edit, savedAt)
    case 'scene':
      return saveSceneDraftEdit(ctx, edit, savedAt)
    case 'project':
      return saveProjectDraftEdit(ctx, edit, savedAt)
    case 'milestone':
      return saveMilestoneDraftEdit(ctx, edit, savedAt)
    case 'appearance':
      return saveAppearanceDraftEdit(ctx, edit, savedAt)
    case 'siteSettings':
      return saveSiteSettingsDraftEdit(ctx, edit, savedAt)
  }
}

/** The draft row of a document: its revision (moves on every save) and save time. */
export function findDraftHead(
  ctx: QueryCtx,
  { collection, key }: DocumentRef,
): Promise<{ revision: number; updatedAt: number } | null> {
  switch (collection) {
    case 'profile':
      return findProfileDraft(ctx, key)
    case 'note':
      return findNote(ctx, key)
    case 'page':
      return findPageDraft(ctx, key)
    case 'scene':
      return findSceneDraft(ctx, key)
    case 'project':
      return findProjectDraft(ctx, key)
    case 'milestone':
      return findMilestoneDraft(ctx, key)
    case 'appearance':
      return findAppearanceDraft(ctx, key)
    case 'siteSettings':
      return findSiteSettingsDraft(ctx, key)
  }
}

/** The revision of a document's draft (moves on every save), or null. */
export async function readDraftRevision(
  ctx: QueryCtx,
  ref: DocumentRef,
): Promise<number | null> {
  const head = await findDraftHead(ctx, ref)
  return head === null ? null : head.revision
}

/** The current draft of a document as a snapshot, or null if it has none. */
export function readDraftSnapshot(
  ctx: QueryCtx,
  { collection, key }: DocumentRef,
): Promise<Snapshot | null> {
  switch (collection) {
    case 'profile':
      return readProfileDraftSnapshot(ctx, key)
    case 'note':
      return readNoteSnapshot(ctx, key)
    case 'page':
      return readPageDraftSnapshot(ctx, key)
    case 'scene':
      return readSceneDraftSnapshot(ctx, key)
    case 'project':
      return readProjectDraftSnapshot(ctx, key)
    case 'milestone':
      return readMilestoneDraftSnapshot(ctx, key)
    case 'appearance':
      return readAppearanceDraftSnapshot(ctx, key)
    case 'siteSettings':
      return readSiteSettingsDraftSnapshot(ctx, key)
  }
}

/** Notes keep their drafts in `model/notes/drafts.ts` (their own saves). */
async function readNoteSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'note'> | null> {
  const draft = await readNoteDraft(ctx, key)
  if (draft === null) {
    return null
  }
  const { slug, topic, linkedProjectKeys } = draft.fields
  return {
    collection: 'note',
    key,
    fields: { slug, topic, linkedProjectKeys },
    content: draft.content,
  }
}

/**
 * What preview shows: the draft a token was issued for, `expired` (the owner
 * opens a new link) or `no-draft`. Tokens are checked in `preview.ts`.
 */
export const previewOutcomeValidator = v.union(
  v.object({
    status: v.literal('ready'),
    document: localizedDocumentValidator,
  }),
  v.object({ status: v.literal('expired') }),
  v.object({ status: v.literal('no-draft') }),
)
export type PreviewOutcome = Infer<typeof previewOutcomeValidator>

/** The draft of one document in one locale, as preview shows it. */
export async function readDraftPreview(
  ctx: QueryCtx,
  target: DocumentRef & { locale: Locale },
): Promise<PreviewOutcome> {
  const snapshot = await readDraftSnapshot(ctx, target)
  if (snapshot === null) {
    return { status: 'no-draft' }
  }
  return {
    status: 'ready',
    document: toLocalizedDocumentFromSnapshot(snapshot, target.locale),
  }
}

/** Draft documents of one collection one read lists; well above the site's size. */
const MAX_DRAFT_DOCUMENTS = 1000

/** Every draft document as a snapshot (what Media counts as draft usage). */
export async function readAllDraftSnapshots(
  ctx: QueryCtx,
): Promise<Snapshot[]> {
  const [
    profiles,
    notes,
    pages,
    scenes,
    projects,
    milestones,
    appearances,
    siteSettings,
  ] = await Promise.all([
    ctx.db.query('profile').take(MAX_DRAFT_DOCUMENTS),
    readNoteDrafts(ctx),
    ctx.db.query('pages').take(MAX_DRAFT_DOCUMENTS),
    ctx.db.query('scenes').take(MAX_DRAFT_DOCUMENTS),
    ctx.db.query('projects').take(MAX_DRAFT_DOCUMENTS),
    ctx.db.query('milestones').take(MAX_DRAFT_DOCUMENTS),
    ctx.db.query('appearance').take(MAX_DRAFT_DOCUMENTS),
    ctx.db.query('siteSettings').take(MAX_DRAFT_DOCUMENTS),
  ])
  const documents: DocumentRef[] = [
    ...profiles.map(({ key }) => ({ collection: 'profile' as const, key })),
    ...notes.map(({ key }) => ({ collection: 'note' as const, key })),
    ...pages.map(({ key }) => ({ collection: 'page' as const, key })),
    ...scenes.map(({ key }) => ({ collection: 'scene' as const, key })),
    ...projects.map(({ key }) => ({ collection: 'project' as const, key })),
    ...milestones.map(({ key }) => ({ collection: 'milestone' as const, key })),
    ...appearances.map(({ key }) => ({
      collection: 'appearance' as const,
      key,
    })),
    ...siteSettings.map(({ key }) => ({
      collection: 'siteSettings' as const,
      key,
    })),
  ]
  const snapshots = await Promise.all(
    documents.map((document) => readDraftSnapshot(ctx, document)),
  )
  return snapshots.filter((snapshot) => snapshot !== null)
}
