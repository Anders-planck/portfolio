import { type Infer, v } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { readDraftSnapshot, saveDraftEdit } from '../content/drafts'
import { readPublishedSnapshot } from '../content/pointers'
import { publishSelection } from '../content/releases'
import { type SnapshotOf, toDocumentPath } from '../content/snapshot'
import { toFieldChanges } from '../publishing/diff'
import { HOME_PAGE, HOME_SCENE } from './read'
import { SEED_PAGE, SEED_SCENE } from './seed'

/**
 * Brings a Home published by an earlier seed up to date, through a draft and
 * a release like any edit. Only what is still as that seed left it changes: a
 * missing stage setting, a title still on one line, a missing index label.
 * With unpublished changes to the page or the scene it stops, so it never
 * publishes the owner's work in progress.
 */

/** Titles as the first seed wrote them: on one line. */
const FIRST_TITLES: Partial<Record<string, string>> = {
  discipline: 'Gli strati dello stesso lavoro.',
  ai: 'Gli agenti propongono, io rivedo.',
  percorso: 'Da Ferrara, un passo alla volta.',
  contatti: 'Parliamo del tuo progetto.',
}

export const homeUpdateValidator = v.union(
  v.object({ status: v.literal('updated') }),
  v.object({ status: v.literal('up-to-date') }),
  v.object({ status: v.literal('not-published') }),
  v.object({
    status: v.literal('draft-pending'),
    documents: v.array(v.string()),
  }),
)
type HomeUpdate = Infer<typeof homeUpdateValidator>

function toUpdatedChapters(page: SnapshotOf<'page'>) {
  const chapters =
    page.content.find(({ locale }) => locale === 'it')?.chapters ?? []
  const seeds = SEED_PAGE.localeEdit.content.chapters
  return chapters.map((chapter) => {
    const seed = seeds.find((entry) => entry.chapterKey === chapter.chapterKey)
    if (seed === undefined) {
      return chapter
    }
    const isFirstTitle = chapter.title === FIRST_TITLES[chapter.chapterKey]
    const isUnlabelled =
      !chapter.indexLabel &&
      'indexLabel' in seed &&
      chapter.eyebrow === seed.eyebrow
    return {
      ...chapter,
      ...(isFirstTitle && { title: seed.title }),
      ...(isUnlabelled && { indexLabel: seed.indexLabel }),
    }
  })
}

function toUpdatedMotion(scene: SnapshotOf<'scene'>) {
  return scene.fields.chapterMotion.map((motion) => {
    const seed = SEED_SCENE.fields.chapterMotion.find(
      (entry) => entry.chapterKey === motion.chapterKey,
    )
    if (seed === undefined) {
      return motion
    }
    const { stageOffset, arrangement, turnEasing } = seed
    return { stageOffset, arrangement, turnEasing, ...motion }
  })
}

async function readHome(ctx: MutationCtx) {
  const [page, scene, livePage, liveScene] = await Promise.all([
    readDraftSnapshot(ctx, HOME_PAGE),
    readDraftSnapshot(ctx, HOME_SCENE),
    readPublishedSnapshot(ctx, HOME_PAGE),
    readPublishedSnapshot(ctx, HOME_SCENE),
  ])
  if (
    page?.collection !== 'page' ||
    scene?.collection !== 'scene' ||
    livePage === null ||
    liveScene === null
  ) {
    return null
  }
  const pending = [
    { live: livePage, draft: page },
    { live: liveScene, draft: scene },
  ]
    .filter(({ live, draft }) => toFieldChanges(live, draft).length > 0)
    .map(({ draft }) => toDocumentPath(draft))
  return { page, scene, pending }
}

export async function updatePublishedHome(
  ctx: MutationCtx,
  now: number,
): Promise<HomeUpdate> {
  const home = await readHome(ctx)
  if (home === null) {
    return { status: 'not-published' }
  }
  if (home.pending.length > 0) {
    return { status: 'draft-pending', documents: home.pending }
  }
  const chapters = toUpdatedChapters(home.page)
  const chapterMotion = toUpdatedMotion(home.scene)
  const { page, scene } = home
  const next = {
    page: {
      ...page,
      content: page.content.map((copy) =>
        copy.locale === 'it' ? { ...copy, chapters } : copy,
      ),
    },
    scene: { ...scene, fields: { ...scene.fields, chapterMotion } },
  }
  if (
    toFieldChanges(page, next.page).length === 0 &&
    toFieldChanges(scene, next.scene).length === 0
  ) {
    return { status: 'up-to-date' }
  }
  const edits = [
    {
      ...HOME_PAGE,
      localeEdit: { locale: 'it' as const, content: { chapters } },
    },
    { ...HOME_SCENE, fields: { chapterMotion } },
  ]
  const selection = await Promise.all(
    edits.map(async (edit) => {
      const { revision } = await saveDraftEdit(ctx, edit, now)
      return { collection: edit.collection, key: edit.key, revision }
    }),
  )
  const requestId = `seed:home:update:${selection.map(({ revision }) => String(revision)).join(':')}`
  const outcome = await publishSelection(
    ctx,
    { selection, note: 'Home aggiornata al mockup', requestId },
    now,
  )
  if (outcome.status !== 'published') {
    throw new Error(`The Home update was not published (${outcome.status})`)
  }
  return { status: 'updated' }
}
