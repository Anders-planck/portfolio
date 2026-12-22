import type { MutationCtx } from '../../_generated/server'
import { readDraftSnapshot } from '../content/drafts'
import { readPublishedSnapshot } from '../content/pointers'
import { publishSelection } from '../content/releases'
import { toFieldChanges } from '../publishing/diff'
import { saveNoteDraftEdit } from './drafts'
import { SEED_NOTE } from './seed'

/**
 * Brings the seed note an earlier seed published up to date with mockup
 * Nota, through a draft and a release. Only a body still as that seed left
 * it changes; with unpublished changes to the note it stops.
 */

const NOTE = { collection: 'note', key: SEED_NOTE.key } as const

const NEW_BODY = SEED_NOTE.localeEdit?.content.body ?? ''

/** The earlier body: today's without the added section and the attributes. */
const OLD_BODY = NEW_BODY.replace(
  /## Perché leggere il diff\n\n[^\n]*\n\n/,
  '',
).replaceAll(/ \{toc="[^"]*" numbered="true"\}| toc="[^"]*"(?=\})/g, '')

async function updatePublishedSeedNote(ctx: MutationCtx, now: number) {
  const [draft, live] = await Promise.all([
    readDraftSnapshot(ctx, NOTE),
    readPublishedSnapshot(ctx, NOTE),
  ])
  const body =
    live?.collection === 'note'
      ? live.content.find(({ locale }) => locale === 'it')?.body
      : undefined
  if (draft === null || live === null || body !== OLD_BODY) {
    return { status: 'up-to-date' as const }
  }
  if (toFieldChanges(live, draft).length > 0) {
    return {
      status: 'draft-pending' as const,
      documents: [`note/${NOTE.key}`],
    }
  }
  const { revision } = await saveNoteDraftEdit(
    ctx,
    {
      key: NOTE.key,
      localeEdit: { locale: 'it', content: { body: NEW_BODY } },
    },
    now,
  )
  await publishSelection(
    ctx,
    {
      selection: [{ ...NOTE, revision }],
      note: 'Nota aggiornata al mockup',
      requestId: `seed:note:${String(revision)}`,
    },
    now,
  )
  return { status: 'updated' as const }
}

type SeedUpdate =
  | { status: 'updated' | 'up-to-date' }
  | { status: 'draft-pending'; documents: string[] }

/** Runs the note's update and reports it together with `others`. */
export async function updateSeedNoteWith(
  ctx: MutationCtx,
  others: SeedUpdate,
  now: number,
): Promise<SeedUpdate> {
  const note = await updatePublishedSeedNote(ctx, now)
  const documents = [others, note].flatMap((update) =>
    update.status === 'draft-pending' ? update.documents : [],
  )
  if (documents.length > 0) {
    return { status: 'draft-pending', documents }
  }
  return note.status === 'updated' ? note : others
}
