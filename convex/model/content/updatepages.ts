import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { addMissingSeedMetrics, AI_SHARE_METRIC_KEYS } from '../metrics/seed'
import { type NoteDraftEdit, saveNoteDraftEdit } from '../notes/drafts'
import { readSeedNoteEdit } from '../notes/updateseed'
import { readPercorsoEdits } from '../percorso/update'
import { readProjectEdits } from '../projects/update'
import { toFieldChanges } from '../publishing/diff'
import { type DraftEdit, readDraftSnapshot, saveDraftEdit } from './drafts'
import { readPublishedSnapshot } from './pointers'
import { publishSelection } from './releases'
import { toDocumentPath } from './snapshot'

/**
 * Brings the pages other than the Home, published by an earlier seed, up to
 * date with their mockups, through a draft and a release like any edit. Only
 * what is still as that seed left it changes: Percorso's copy
 * (`percorso/update.ts`), the projects (`projects/update.ts`) and the seed
 * note (`notes/updateseed.ts`), in one release. With unpublished changes to
 * one of those documents it writes nothing, so it never publishes the owner's
 * work in progress.
 */

/** The metrics that came with the mockups' figures. */
const NEW_METRIC_KEYS = [
  'madisoft-prs',
  'leco-commits',
  ...AI_SHARE_METRIC_KEYS,
]

export const pagesUpdateValidator = v.union(
  v.object({ status: v.literal('updated') }),
  v.object({ status: v.literal('up-to-date') }),
  v.object({
    status: v.literal('draft-pending'),
    documents: v.array(v.string()),
  }),
)
type PagesUpdate = Infer<typeof pagesUpdateValidator>

type PageEdit = DraftEdit | (NoteDraftEdit & { collection: 'note' })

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

export async function updatePublishedPages(
  ctx: MutationCtx,
  now: number,
): Promise<PagesUpdate> {
  const needed = [
    ...(await readPercorsoEdits(ctx)),
    ...(await readProjectEdits(ctx)),
    await readSeedNoteEdit(ctx),
  ]
  const read = await Promise.all(
    needed.flatMap((edit) => (edit === null ? [] : [readPending(ctx, edit)])),
  )
  const documents = read.flatMap((entry) => entry ?? [])
  if (documents.length === 0) {
    return { status: 'up-to-date' }
  }
  const pending = documents.flatMap(({ pendingPath }) => pendingPath ?? [])
  if (pending.length > 0) {
    return { status: 'draft-pending', documents: pending }
  }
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
  return { status: 'updated' }
}
