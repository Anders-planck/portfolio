import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { toFieldChanges } from '../publishing/diff'
import { type DraftEdit, readDraftSnapshot, saveDraftEdit } from './drafts'
import { readPublishedSnapshot } from './pointers'
import type { ProjectColorToken } from './project'
import { publishSelection } from './releases'
import { toDocumentPath } from './snapshot'

/**
 * Brings the pages other than the Home, published by an earlier seed, up to
 * date with their mockups, through a draft and a release like any edit. Only
 * what is still as that seed left it changes: the Percorso title on one line,
 * two projects still white. With unpublished changes to one of those
 * documents it stops, so it never publishes the owner's work in progress.
 */

const PROFILE = { collection: 'profile', key: 'main' } as const
const ONE_LINE_TITLE = 'Da Ferrara, un passo alla volta.'
const TWO_LINE_TITLE = 'Da Ferrara,\nun passo alla volta.'

/** The colours the mockup Lavori gives the slabs the first seed left white. */
const SLAB_COLORS: readonly { key: string; colorToken: ProjectColorToken }[] = [
  { key: 'wortschatz', colorToken: 'purple' },
  { key: 'bussola', colorToken: 'gray' },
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

/** The edit a document still needs, if any, and whether a draft is pending. */
async function readPending(ctx: MutationCtx, edit: DraftEdit) {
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

async function readProfileEdit(ctx: MutationCtx) {
  const profile = await readPublishedSnapshot(ctx, PROFILE)
  const title =
    profile?.collection === 'profile'
      ? profile.content.find(({ locale }) => locale === 'it')?.percorsoTitle
      : undefined
  return title === ONE_LINE_TITLE
    ? {
        ...PROFILE,
        localeEdit: {
          locale: 'it' as const,
          content: { percorsoTitle: TWO_LINE_TITLE },
        },
      }
    : null
}

async function readColorEdit(
  ctx: MutationCtx,
  { key, colorToken }: (typeof SLAB_COLORS)[number],
) {
  const ref = { collection: 'project' as const, key }
  const project = await readPublishedSnapshot(ctx, ref)
  return project?.collection === 'project' &&
    project.fields.colorToken === 'surface'
    ? { ...ref, fields: { colorToken } }
    : null
}

export async function updatePublishedPages(
  ctx: MutationCtx,
  now: number,
): Promise<PagesUpdate> {
  const needed = await Promise.all([
    readProfileEdit(ctx),
    ...SLAB_COLORS.map((slab) => readColorEdit(ctx, slab)),
  ])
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
  const selection = await Promise.all(
    documents.map(async ({ edit }) => {
      const { revision } = await saveDraftEdit(ctx, edit, now)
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
