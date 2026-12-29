import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { addMissingSeedMetrics, AI_SHARE_METRIC_KEYS } from '../metrics/seed'
import { type NoteDraftEdit, saveNoteDraftEdit } from '../notes/drafts'
import { SEED_NOTE } from '../notes/seed'
import { readSeedNoteEdit } from '../notes/updateseed'
import { SEED_MILESTONES } from '../percorso/seed'
import { readPercorsoEdits } from '../percorso/update'
import { SEED_PROJECTS } from '../projects/seed'
import { readProjectEdits } from '../projects/update'
import { toFieldChanges } from '../publishing/diff'
import {
  readTranslationFill,
  toFillReport,
  translationFillValidator,
  writeTranslationFill,
} from '../seed/fill'
import { type DraftEdit, readDraftSnapshot, saveDraftEdit } from './drafts'
import { readPublishedSnapshot } from './pointers'
import { publishSelection } from './releases'
import { SEED_PROFILE } from './seed'
import { type DocumentRef, toDocumentPath } from './snapshot'

/**
 * Brings the pages other than the Home, published by an earlier seed, up to
 * date with their mockups, through a draft and a release like any edit. Only
 * what is still as that seed left it changes: Percorso's copy
 * (`percorso/update.ts`), the projects (`projects/update.ts`) and the seed
 * note (`notes/updateseed.ts`), in one release. With unpublished changes to
 * one of those documents it writes nothing, so it never publishes the owner's
 * work in progress. Then it brings the seed's translations to those
 * documents (`seed/fill.ts`). A dry run writes nothing and says what a run
 * would write; the translations it lists are read against the Italian as it
 * is before the run.
 */

/** The metrics that came with the mockups' figures. */
const NEW_METRIC_KEYS = [
  'madisoft-prs',
  'leco-commits',
  ...AI_SHARE_METRIC_KEYS,
]

export const pagesUpdateValidator = v.union(
  v.object({
    status: v.literal('updated'),
    translations: translationFillValidator,
  }),
  v.object({
    status: v.literal('up-to-date'),
    translations: translationFillValidator,
  }),
  v.object({
    status: v.literal('draft-pending'),
    documents: v.array(v.string()),
  }),
  v.object({
    status: v.literal('dry-run'),
    /** The documents whose Italian a run would bring to the mockups. */
    documents: v.array(v.string()),
    translations: translationFillValidator,
  }),
)
type PagesUpdate = Infer<typeof pagesUpdateValidator>

type PageEdit = DraftEdit | (NoteDraftEdit & { collection: 'note' })

/** The documents besides the Home that the seed translates. */
const TRANSLATED_DOCUMENTS: readonly DocumentRef[] = [
  { collection: 'profile', key: SEED_PROFILE.key },
  ...SEED_MILESTONES.map(({ collection, key }) => ({ collection, key })),
  ...SEED_PROJECTS.map(({ key }) => ({ collection: 'project' as const, key })),
  { collection: 'note', key: SEED_NOTE.key },
]

/** Notes keep their own draft saves (`notes/drafts.ts`). */
function savePageEdit(ctx: MutationCtx, edit: PageEdit, now: number) {
  return edit.collection === 'note'
    ? saveNoteDraftEdit(ctx, edit, now)
    : saveDraftEdit(ctx, edit, now)
}

/** The edit a document still needs, if any, and whether a draft is pending. */
async function readPending(ctx: MutationCtx, edit: PageEdit) {
  const [draft, live] = await Promise.all([
    readDraftSnapshot(ctx, edit),
    readPublishedSnapshot(ctx, edit),
  ])
  if (draft === null || live === null) {
    return null
  }
  const isPending = toFieldChanges(live, draft).length > 0
  return { edit, draft, pendingPath: isPending ? toDocumentPath(draft) : null }
}

async function readStaleDocuments(ctx: MutationCtx) {
  const needed = [
    ...(await readPercorsoEdits(ctx)),
    ...(await readProjectEdits(ctx)),
    await readSeedNoteEdit(ctx),
  ]
  const read = await Promise.all(
    needed.flatMap((edit) => (edit === null ? [] : [readPending(ctx, edit)])),
  )
  return read.flatMap((entry) => entry ?? [])
}

/** Saves the mockups' Italian and publishes it, in one release. */
async function writeMockupCopy(
  ctx: MutationCtx,
  documents: readonly { edit: PageEdit }[],
  now: number,
) {
  // The metrics the new copy reads; nothing is written before this point.
  await addMissingSeedMetrics(ctx, NEW_METRIC_KEYS, now)
  const selection = await Promise.all(
    documents.map(async ({ edit }) => {
      const { revision } = await savePageEdit(ctx, edit, now)
      return { collection: edit.collection, key: edit.key, revision }
    }),
  )
  const revisions = selection.map(({ revision }) => String(revision)).join(':')
  const outcome = await publishSelection(
    ctx,
    {
      selection,
      note: 'Pagine aggiornate ai mockup',
      requestId: `seed:pages:update:${revisions}`,
    },
    now,
  )
  if (outcome.status !== 'published') {
    throw new Error(`The pages update was not published (${outcome.status})`)
  }
}

export async function updatePublishedPages(
  ctx: MutationCtx,
  now: number,
  isDryRun: boolean,
): Promise<PagesUpdate> {
  const documents = await readStaleDocuments(ctx)
  const fill = await readTranslationFill(ctx, TRANSLATED_DOCUMENTS)
  const pending = [
    ...new Set([
      ...documents.flatMap(({ pendingPath }) => pendingPath ?? []),
      ...fill.pending,
    ]),
  ]
  if (pending.length > 0) {
    return { status: 'draft-pending', documents: pending }
  }
  if (isDryRun) {
    return {
      status: 'dry-run',
      documents: documents.map(({ edit }) => toDocumentPath(edit)),
      translations: toFillReport(fill.fills),
    }
  }
  if (documents.length > 0) {
    await writeMockupCopy(ctx, documents, now)
  }
  // The Italian may have just changed: the fill reads it again.
  const { fills } =
    documents.length > 0
      ? await readTranslationFill(ctx, TRANSLATED_DOCUMENTS)
      : fill
  await writeTranslationFill(ctx, fills, now)
  const translations = toFillReport(fills)
  const isUpdated = documents.length > 0 || translations.written.length > 0
  return { status: isUpdated ? 'updated' : 'up-to-date', translations }
}
