import type { MutationCtx } from '../../_generated/server'
import type { DraftEdit } from '../content/drafts'
import { findPublishedPointer } from '../content/pointers'
import { publishSelection } from '../content/releases'
import { SEED_MILESTONES } from '../percorso/seed'
import { saveSeedDraftEdit } from '../seed/translations'
import { HOME_PAGE, HOME_SCENE } from './read'

/**
 * A `\n` in a title is a line break: the page sets each line on its own, as
 * the mockup does. A chapter's `indexLabel` is its short name (cms-pagine,
 * column "Capitolo") where the eyebrow is longer.
 *
 * Seed Home, only from verified copy in the mockups (`Home`, `Lavori`,
 * `cms-pagine`, `cms-scena`; PLAN → Seed content). Left out on purpose:
 * every free number (ADR 0004: "quasi 4 anni", "Tutti i 9 lavori",
 * "Next 16" and the slab proofs wait for metrics), anything about Madisoft
 * beyond the employer name and the method (its title is the employer's
 * name, its domain stays out), and "i due casi reali" (resolution 12: "un
 * caso reale" until the note tells two). Written in Italian; the other
 * locales come from `../seed/translations`.
 */

const HOME_CHAPTERS = [
  { key: 'hero', scrollShare: 15, source: 'profile' },
  { key: 'discipline', scrollShare: 18, source: 'faces' },
  { key: 'lavori', scrollShare: 20, source: 'projects' },
  { key: 'ai', scrollShare: 16, source: 'page' },
  { key: 'percorso', scrollShare: 16, source: 'milestones' },
  { key: 'contatti', scrollShare: 15, source: 'contacts' },
] as const

const NO_COPY = { title: '', body: '', points: [], ctas: [] }

export const SEED_PAGE = {
  ...HOME_PAGE,
  fields: {
    chapters: HOME_CHAPTERS.map((chapter) => ({ ...chapter, isVisible: true })),
  },
  localeEdit: {
    locale: 'it',
    content: {
      chapters: [
        {
          ...NO_COPY,
          chapterKey: 'hero',
          eyebrow: 'Hero',
          ctas: [
            { label: 'Tutti i lavori', href: '/lavori' },
            { label: 'CV · PDF', href: '/cv' },
          ],
        },
        {
          ...NO_COPY,
          chapterKey: 'discipline',
          eyebrow: 'Discipline',
          title: 'Gli strati\ndello stesso lavoro.',
          body: 'Frontend, backend, mobile nativo e AI con regole. Ogni lastra rimanda a un progetto che si può verificare.',
        },
        {
          ...NO_COPY,
          chapterKey: 'lavori',
          eyebrow: 'Lavori selezionati',
          indexLabel: 'Lavori',
          title: 'Ogni lastra è un progetto.',
          ctas: [{ label: 'Tutti i lavori', href: '/lavori' }],
        },
        {
          ...NO_COPY,
          chapterKey: 'ai',
          eyebrow: 'Come uso l’AI',
          indexLabel: 'AI',
          title: 'Gli agenti propongono,\nio rivedo.',
          body: 'Leggo il diff prima del merge e cerco questi problemi:',
          points: [
            'Errori di architettura',
            'Codice morto e modifiche parallele',
            'Regole perse a contesto pieno',
            'Decisioni prese da solo',
            'Merge tra worktree che si sovrascrivono',
          ],
          ctas: [{ label: 'Leggi la nota con un caso reale', href: '/note' }],
        },
        {
          ...NO_COPY,
          chapterKey: 'percorso',
          eyebrow: 'Percorso',
          title: 'Da Ferrara,\nun passo alla volta.',
          ctas: [{ label: 'Percorso completo', href: '/percorso' }],
        },
        {
          ...NO_COPY,
          chapterKey: 'contatti',
          eyebrow: 'Contatti',
          title: 'Parliamo del\ntuo progetto.',
        },
      ],
    },
  },
} satisfies DraftEdit

export const SEED_SCENE = {
  ...HOME_SCENE,
  fields: {
    faces: [
      { key: 'frontend', year: 2026, projectKey: 'madisoft' },
      { key: 'backend', year: 2025, projectKey: 'sdk' },
      { key: 'mobile', year: 2025, projectKey: 'expo' },
      { key: 'ai', year: 2026, projectKey: 'pizzeria' },
    ],
    size: 'medium',
    perspective: 'distant',
    tiltDeg: 14,
    // The mockup's stage per phase (Home, renderVals): the hero eases its
    // turn; the Discipline chapter takes the Block apart; the gallery lays
    // the faces out as slabs; the others hold it smaller, to the right.
    chapterMotion: [
      {
        chapterKey: 'hero',
        turnDeg: 120,
        scale: 1,
        stageOffset: { xRem: 16, yRem: 0 },
        arrangement: 'block',
        turnEasing: 'out',
      },
      {
        chapterKey: 'discipline',
        turnDeg: 85,
        scale: 0.82,
        stageOffset: { xRem: 16, yRem: 0 },
        arrangement: 'disassemble',
        turnEasing: 'linear',
      },
      {
        chapterKey: 'lavori',
        turnDeg: 0,
        scale: 1,
        stageOffset: { xRem: 0, yRem: 2.5 },
        arrangement: 'gallery',
        turnEasing: 'linear',
      },
      {
        chapterKey: 'ai',
        turnDeg: 70,
        scale: 0.62,
        stageOffset: { xRem: 22, yRem: 0 },
        arrangement: 'block',
        turnEasing: 'linear',
      },
      {
        chapterKey: 'percorso',
        turnDeg: 70,
        scale: 0.62,
        stageOffset: { xRem: 22, yRem: 0 },
        arrangement: 'block',
        turnEasing: 'linear',
      },
      {
        chapterKey: 'contatti',
        turnDeg: 50,
        scale: 0.75,
        stageOffset: { xRem: 16, yRem: 0 },
        arrangement: 'block',
        turnEasing: 'linear',
      },
    ],
    drag: { isEnabled: true, pitchLimitDeg: 20 },
    pointerFollow: {
      isEnabled: true,
      yawDeg: 30,
      pitchDeg: 10,
      afterTurnDeg: 6,
    },
  },
  localeEdit: {
    locale: 'it',
    content: {
      faces: [
        { faceKey: 'frontend', label: 'Frontend' },
        { faceKey: 'backend', label: 'Backend' },
        { faceKey: 'mobile', label: 'Mobile nativo' },
        { faceKey: 'ai', label: 'AI controllata' },
      ],
    },
  },
} satisfies DraftEdit

/**
 * Saves and publishes the seed Home (page, scene, projects, milestones) in
 * one release, unless the Home page is already published (so retries are
 * safe). A seed that does not publish is a bug: it throws.
 */
export async function publishSeedHomeOnce(ctx: MutationCtx, now: number) {
  if ((await findPublishedPointer(ctx, HOME_PAGE)) !== null) {
    return
  }
  const edits = [SEED_PAGE, SEED_SCENE, ...SEED_MILESTONES]
  // Different documents: the saves do not touch each other.
  const selection = await Promise.all(
    edits.map(async (edit) => {
      const { revision } = await saveSeedDraftEdit(ctx, edit, now)
      return { collection: edit.collection, key: edit.key, revision }
    }),
  )
  const outcome = await publishSelection(
    ctx,
    { selection, note: 'Home iniziale', requestId: 'seed:home:initial' },
    now,
  )
  if (outcome.status !== 'published') {
    const findings = 'findings' in outcome ? outcome.findings : []
    const messages = findings.map((finding) => finding.message)
    throw new Error(
      `The seed Home was not published (${outcome.status}): ${messages.join('; ')}`,
    )
  }
}
