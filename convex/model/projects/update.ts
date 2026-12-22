import type { MutationCtx } from '../../_generated/server'
import type { DraftEdit } from '../content/drafts'
import { readPublishedSnapshot } from '../content/pointers'
import {
  pickProjectContentFields,
  type ProjectColorToken,
  type ProjectContentFields,
  type ProjectFields,
  toProjectFields,
} from '../content/project'
import { SEED_PROJECTS } from './seed'
import { toStableJson } from './stablejson'

/**
 * The edits that bring projects published by an earlier seed up to date with
 * the mockups Lavori and ProgettoView. A colour or a text the project page
 * gained is written only while empty, and a list or a proof only while it
 * still holds what that seed wrote, so the owner's choices stay.
 */

/** The slabs the first seed left white. */
const SLAB_COLORS: Partial<Record<string, ProjectColorToken>> = {
  wortschatz: 'purple',
  bussola: 'gray',
}

/** What an earlier seed wrote where the figures changed since. */
const OLD_FIGURES: Partial<
  Record<string, Pick<ProjectContentFields, 'stats' | 'proof'>>
> = {
  madisoft: { stats: [], proof: '' },
  leco: {
    stats: [{ label: 'File di test', value: '{{m:leco-test-files}}' }],
    proof: '{{m:leco-test-files}} file di test',
  },
}

/** The paragraphs an earlier seed wrote without their two counts. */
const OLD_AI_DEV: Partial<Record<string, string>> = {
  sdk: 'Claude Code in una parte dei commit; il resto senza agenti.',
  pizzeria:
    'Lavoro con Claude dentro regole e CI obbligatorie. Caso reale: una risposta del cliente poteva cambiare un ordine già deciso; chiuso con condizioni nella stessa transazione.',
  leco: 'AGENTS.md e CLAUDE.md in ogni repo, CI obbligatoria.',
  bussola:
    'Un agente a contesto vuoto per ticket, review su due assi. Caso reale: dopo il merge ho trovato dei buchi e li ho chiusi con test.',
  comanda:
    'Specifica, user story, flussi e schermate di design fatte con Claude.',
}

/** The "when" that named the site, which is now a link under the title. */
const OLD_WHEN_TEXT: Partial<Record<string, string>> = {
  leco: 'apr–ago 2026 · sere e weekend · leco.app',
  parseur: 'ott 2025 · parseur.vercel.app',
}

/** The share's label, the paragraph and the "when", where still the seed's. */
function toAiEdits(
  { key, content: seeded }: (typeof SEED_PROJECTS)[number],
  copy: ProjectContentFields,
): Partial<ProjectContentFields> {
  return {
    ...(copy.aiShareLabel === '' &&
      seeded.aiShareLabel !== undefined && {
        aiShareLabel: seeded.aiShareLabel,
      }),
    ...(copy.aiDev === OLD_AI_DEV[key] && { aiDev: seeded.aiDev }),
    ...(copy.whenText === OLD_WHEN_TEXT[key] && { whenText: seeded.whenText }),
  }
}

/** The addresses and the share's metrics, only while none was chosen. */
function toNewFieldEdits(
  { fields: seeded }: (typeof SEED_PROJECTS)[number],
  { links, aiShare }: ProjectFields,
): Partial<ProjectFields> {
  const hasNewLinks =
    Object.values(links).every((href) => href === '') &&
    Object.values(seeded.links).some((href) => href !== '')
  const hasNoShare =
    aiShare.countMetricKey === '' && aiShare.totalMetricKey === ''
  return {
    ...(hasNewLinks && { links: seeded.links }),
    ...(hasNoShare &&
      seeded.aiShare !== undefined && { aiShare: seeded.aiShare }),
  }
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
      const written = toStableJson(seeded[field] ?? '')
      const isEarlier =
        written.includes("'") &&
        toStableJson(copy[field]) === written.replaceAll("'", '’')
      return isEarlier ? [[field, seeded[field]]] : []
    }),
  )
}

/** The figures of `seeded` where the project still has an earlier seed's. */
function toFigureEdits(
  { key, content: seeded }: (typeof SEED_PROJECTS)[number],
  copy: ProjectContentFields,
): Partial<ProjectContentFields> {
  const old = OLD_FIGURES[key]
  return {
    ...(toStableJson(copy.stats) === toStableJson(old?.stats) && {
      stats: seeded.stats,
    }),
    ...(copy.proof === old?.proof && { proof: seeded.proof }),
  }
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
  const content = {
    ...toStraightEdits(seeded, copy),
    ...(copy.whenText === '' &&
      seeded.whenText !== undefined && { whenText: seeded.whenText }),
    ...(copy.sourceText === '' &&
      seeded.sourceText !== undefined && { sourceText: seeded.sourceText }),
    ...toFigureEdits(project, copy),
    ...toAiEdits(project, copy),
  }
  const fields = {
    ...toFieldEdits(project, snapshot.fields),
    ...toNewFieldEdits(project, toProjectFields(snapshot.fields)),
  }
  if (Object.keys(content).length + Object.keys(fields).length === 0) {
    return null
  }
  return { ...ref, fields, localeEdit: { locale: 'it', content } }
}

export function readProjectEdits(ctx: MutationCtx) {
  return Promise.all(
    SEED_PROJECTS.map((project) => readProjectEdit(ctx, project)),
  )
}
