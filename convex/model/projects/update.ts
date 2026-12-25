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
import { toSnapshotFromStored } from '../content/storedsnapshot'
import { SEED_PROJECTS } from './seed'
import { toStableJson } from './stablejson'

/**
 * The edits that bring projects published by an earlier seed up to date with
 * the mockups Lavori and ProgettoView. A colour, an address or a text the
 * project page gained is written only where it was never written, and a list
 * or a proof only while it still holds what that seed wrote, so the owner's
 * choices stay, an emptied value included.
 */

/** One published state of a project: what the owner could see and change. */
interface Published {
  fields: ProjectFields
  copy: ProjectContentFields
}

/** The most versions of one project read back to know what it ever held. */
const MAX_VERSIONS_READ = 500

/**
 * Whether no published version ever held a value there. A value that is
 * empty now but was not once, the owner cleared.
 */
const isNeverWritten = (
  history: readonly Published[],
  read: (published: Published) => string | readonly unknown[],
) => history.every((published) => read(published).length === 0)

const readLinks = ({ fields }: Published) =>
  Object.values(fields.links).join('')
const readShare = ({ fields }: Published) =>
  `${fields.aiShare.countMetricKey}${fields.aiShare.totalMetricKey}`

/** The slabs the first seed left white. */
const SLAB_COLORS: Partial<Record<string, ProjectColorToken>> = {
  wortschatz: 'purple',
  bussola: 'gray',
}

/** What an earlier seed wrote where the figures changed since. */
const OLD_FIGURES: Partial<
  Record<string, Partial<Pick<ProjectContentFields, 'stats' | 'proof'>>>
> = {
  madisoft: { stats: [], proof: '' },
  pizzeria: { stats: [{ label: 'CI', value: 'su ogni PR' }] },
  parseur: { stats: [] },
  bussola: { stats: [] },
  comanda: { stats: [{ label: 'UI', value: 'Astryx' }] },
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
  history: readonly Published[],
): Partial<ProjectContentFields> {
  return {
    ...(isNeverWritten(history, (published) => published.copy.aiShareLabel) &&
      seeded.aiShareLabel !== undefined && {
        aiShareLabel: seeded.aiShareLabel,
      }),
    ...(copy.aiDev === OLD_AI_DEV[key] && { aiDev: seeded.aiDev }),
    ...(copy.whenText === OLD_WHEN_TEXT[key] && { whenText: seeded.whenText }),
  }
}

/** The addresses and the share's metrics, only where none was ever chosen. */
function toNewFieldEdits(
  { fields: seeded }: (typeof SEED_PROJECTS)[number],
  history: readonly Published[],
): Partial<ProjectFields> {
  const hasNewLinks =
    isNeverWritten(history, readLinks) &&
    Object.values(seeded.links).some((href) => href !== '')
  return {
    ...(hasNewLinks && { links: seeded.links }),
    ...(isNeverWritten(history, readShare) &&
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
  history: readonly Published[],
): Partial<ProjectContentFields> {
  const old = OLD_FIGURES[key]
  // Where that seed wrote nothing, empty may also be the owner's clearing.
  const isUntouched = (field: 'stats' | 'proof') =>
    old?.[field] !== undefined &&
    toStableJson(copy[field]) === toStableJson(old[field]) &&
    (old[field].length > 0 ||
      isNeverWritten(history, (published) => published.copy[field]))
  return {
    ...(isUntouched('stats') && { stats: seeded.stats }),
    ...(isUntouched('proof') && { proof: seeded.proof }),
  }
}

function toFieldEdits(
  { key, fields: seeded }: (typeof SEED_PROJECTS)[number],
  live: ProjectFields,
  history: readonly Published[],
): Partial<ProjectFields> {
  const slab = SLAB_COLORS[key]
  const isNewTint = (field: 'tagColorToken' | 'lastStepColorToken') =>
    seeded[field] !== undefined &&
    isNeverWritten(history, (published) => published.fields[field])
  return {
    ...(slab !== undefined &&
      live.colorToken === 'surface' && { colorToken: slab }),
    ...(isNewTint('tagColorToken') && {
      tagColorToken: seeded.tagColorToken,
    }),
    ...(isNewTint('lastStepColorToken') && {
      lastStepColorToken: seeded.lastStepColorToken,
    }),
  }
}

async function readHistory(
  ctx: MutationCtx,
  key: string,
): Promise<Published[]> {
  const versions = await ctx.db
    .query('versions')
    .withIndex('by_collection_and_key_and_created_at', (query) =>
      query.eq('collection', 'project').eq('key', key),
    )
    .order('desc')
    .take(MAX_VERSIONS_READ)
  return versions.flatMap(({ snapshot }) => {
    const published = toSnapshotFromStored(snapshot)
    if (published.collection !== 'project') {
      return []
    }
    const italian = published.content.find(({ locale }) => locale === 'it')
    return italian === undefined
      ? []
      : [
          {
            fields: toProjectFields(published.fields),
            copy: pickProjectContentFields(italian),
          },
        ]
  })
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
  const history = await readHistory(ctx, key)
  const isNewText = (field: 'whenText' | 'sourceText') =>
    seeded[field] !== undefined &&
    isNeverWritten(history, (published) => published.copy[field])
  const content = {
    ...toStraightEdits(seeded, copy),
    ...(isNewText('whenText') && { whenText: seeded.whenText }),
    ...(isNewText('sourceText') && { sourceText: seeded.sourceText }),
    ...toFigureEdits(project, copy, history),
    ...toAiEdits(project, copy, history),
  }
  const fields = {
    ...toFieldEdits(project, toProjectFields(snapshot.fields), history),
    ...toNewFieldEdits(project, history),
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
