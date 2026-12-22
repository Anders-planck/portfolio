import type { MutationCtx } from '../../_generated/server'
import type { DraftEdit } from '../content/drafts'
import { readPublishedSnapshot } from '../content/pointers'
import {
  pickProjectContentFields,
  type ProjectColorToken,
  type ProjectContentFields,
  type ProjectFields,
} from '../content/project'
import { addMissingSeedMetrics } from '../metrics/seed'
import { SEED_PROJECTS } from './seed'

/**
 * The edits that bring projects published by an earlier seed up to date with
 * the mockups Lavori and ProgettoView. A colour or a text the project page
 * gained is written only while empty, and a list only while it still holds
 * what that seed wrote, so the owner's choices stay.
 */

/** The slabs the first seed left white. */
const SLAB_COLORS: Partial<Record<string, ProjectColorToken>> = {
  wortschatz: 'purple',
  bussola: 'gray',
}

/** The figures an earlier seed gave a project whose figures changed since. */
const OLD_STATS: Partial<Record<string, ProjectContentFields['stats']>> = {
  madisoft: [],
  leco: [{ label: 'File di test', value: '{{m:leco-test-files}}' }],
}

/** The metric each of those projects now reads. */
const NEW_METRICS: Partial<Record<string, string>> = {
  madisoft: 'madisoft-prs',
  leco: 'leco-commits',
}

/** The copy whose apostrophes the mockup writes straight. */
const STRAIGHT_FIELDS = [
  'subtitle',
  'problem',
  'architecture',
  'architectureNote',
  'limits',
  'aiDev',
] as const

/** Each of those still holding the earlier seed's typographic apostrophes. */
function toStraightEdits(
  seeded: (typeof SEED_PROJECTS)[number]['content'],
  copy: ProjectContentFields,
): Partial<ProjectContentFields> {
  return Object.fromEntries(
    STRAIGHT_FIELDS.flatMap((field) => {
      // A field the seed leaves out has nothing to restore.
      const written = JSON.stringify(seeded[field] ?? '')
      const isEarlier =
        written.includes("'") &&
        JSON.stringify(copy[field]) === written.replaceAll("'", '’')
      return isEarlier ? [[field, seeded[field]]] : []
    }),
  )
}

function toFieldEdits(
  { key, fields: seeded }: (typeof SEED_PROJECTS)[number],
  live: ProjectFields,
): Partial<ProjectFields> {
  const slab = SLAB_COLORS[key]
  return {
    ...(slab !== undefined &&
      live.colorToken === 'surface' && { colorToken: slab }),
    ...(live.tagColorToken === '' &&
      seeded.tagColorToken !== undefined && {
        tagColorToken: seeded.tagColorToken,
      }),
    ...(live.lastStepColorToken === '' &&
      seeded.lastStepColorToken !== undefined && {
        lastStepColorToken: seeded.lastStepColorToken,
      }),
  }
}

async function readProjectEdit(
  ctx: MutationCtx,
  project: (typeof SEED_PROJECTS)[number],
  now: number,
): Promise<DraftEdit | null> {
  const { key, content: seeded } = project
  const ref = { collection: 'project' as const, key }
  const snapshot = await readPublishedSnapshot(ctx, ref)
  if (snapshot?.collection !== 'project') {
    return null
  }
  const italian = snapshot.content.find(({ locale }) => locale === 'it')
  if (italian === undefined) {
    return null
  }
  const copy = pickProjectContentFields(italian)
  const hasOldStats =
    JSON.stringify(copy.stats) === JSON.stringify(OLD_STATS[key])
  const metric = NEW_METRICS[key]
  if (hasOldStats && metric !== undefined) {
    await addMissingSeedMetrics(ctx, [metric], now)
  }
  const content = {
    ...toStraightEdits(seeded, copy),
    ...(copy.whenText === '' &&
      seeded.whenText !== undefined && { whenText: seeded.whenText }),
    ...(copy.sourceText === '' &&
      seeded.sourceText !== undefined && { sourceText: seeded.sourceText }),
    ...(hasOldStats && { stats: seeded.stats }),
  }
  const fields = toFieldEdits(project, snapshot.fields)
  if (Object.keys(content).length + Object.keys(fields).length === 0) {
    return null
  }
  return { ...ref, fields, localeEdit: { locale: 'it', content } }
}

export function readProjectEdits(ctx: MutationCtx, now: number) {
  return Promise.all(
    SEED_PROJECTS.map((project) => readProjectEdit(ctx, project, now)),
  )
}
