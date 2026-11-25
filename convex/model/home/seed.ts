import type { MutationCtx } from '../../_generated/server'
import { type DraftEdit, saveDraftEdit } from '../content/drafts'
import { findPublishedPointer } from '../content/pointers'
import type { ProjectContentFields, ProjectFields } from '../content/project'
import { publishSelection } from '../content/releases'
import { HOME_PAGE, HOME_SCENE } from './read'

/**
 * Seed Home, only from verified copy in the mockups (`Home`, `Lavori`,
 * `cms-pagine`, `cms-scena`; PLAN → Seed content). Left out on purpose:
 * every free number (ADR 0004: "quasi 4 anni", "Tutti i 9 lavori",
 * "Next 16" and the slab proofs wait for metrics), anything about Madisoft
 * beyond the employer name and the method (its title is the employer's
 * name, its domain stays out), and "i due casi reali" (resolution 12: "un
 * caso reale" until the note tells two). Only Italian: the other locales
 * fall back to it until the owner translates.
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

const SEED_PAGE: DraftEdit = {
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
          title: 'Quattro strati dello stesso lavoro.',
          body: 'Frontend, backend, mobile nativo e AI con regole. Ogni lastra rimanda a un progetto che si può verificare.',
        },
        {
          ...NO_COPY,
          chapterKey: 'lavori',
          eyebrow: 'Lavori selezionati',
          title: 'Ogni lastra è un progetto.',
          ctas: [{ label: 'Tutti i lavori', href: '/lavori' }],
        },
        {
          ...NO_COPY,
          chapterKey: 'ai',
          eyebrow: 'Come uso l’AI',
          title: 'Gli agenti propongono, io rivedo.',
          body: 'Leggo il diff prima del merge e cerco cinque problemi:',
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
          title: 'Da Ferrara, un passo alla volta.',
          ctas: [{ label: 'Percorso completo', href: '/percorso' }],
        },
        {
          ...NO_COPY,
          chapterKey: 'contatti',
          eyebrow: 'Contatti',
          title: 'Parliamo del tuo progetto.',
        },
      ],
    },
  },
}

const SEED_SCENE: DraftEdit = {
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
    chapterMotion: [
      { chapterKey: 'hero', turnDeg: 120, scale: 1 },
      { chapterKey: 'discipline', turnDeg: 85, scale: 0.82 },
      { chapterKey: 'lavori', turnDeg: 0, scale: 1 },
      { chapterKey: 'ai', turnDeg: 70, scale: 0.62 },
      { chapterKey: 'percorso', turnDeg: 70, scale: 0.62 },
      { chapterKey: 'contatti', turnDeg: 50, scale: 0.75 },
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
}

interface SeedProject {
  key: string
  fields: Omit<ProjectFields, 'order'>
  content: ProjectContentFields
}

/** The five projects of the Home mockup, in its order (Lavori's lines). */
const SEED_PROJECTS: readonly SeedProject[] = [
  {
    key: 'madisoft',
    fields: { kind: 'work', visibility: 'reserved', colorToken: 'surface' },
    content: { title: 'Madisoft', line: 'Responsabile del frontend' },
  },
  {
    key: 'sdk',
    fields: { kind: 'open-source', visibility: 'public', colorToken: 'blue' },
    content: {
      title: 'SDK e-receipts',
      line: 'TypeScript per Node e React Native',
    },
  },
  {
    key: 'expo',
    fields: { kind: 'open-source', visibility: 'public', colorToken: 'accent' },
    content: { title: 'Expo Mutual TLS', line: 'Swift + Kotlin, un’API sola' },
  },
  {
    key: 'pizzeria',
    fields: { kind: 'client', visibility: 'public', colorToken: 'orange' },
    content: {
      title: 'Ordini da QR per una pizzeria',
      line: 'Cucina in tempo reale',
    },
  },
  {
    key: 'leco',
    fields: { kind: 'personal', visibility: 'public', colorToken: 'yellow' },
    content: { title: 'LECO', line: 'Laravel · TanStack · GCP' },
  },
]

function toDraftEditFromSeedProject(
  { key, fields, content }: SeedProject,
  position: number,
): DraftEdit {
  return {
    collection: 'project',
    key,
    fields: { ...fields, order: position + 1 },
    localeEdit: { locale: 'it', content },
  }
}

/** The four steps of the Home mockup's timeline. */
const SEED_MILESTONES: DraftEdit[] = [
  {
    collection: 'milestone',
    key: 'unife',
    fields: {
      startedOn: { year: 2020, month: null },
      endedOn: { year: 2025, month: null },
    },
    localeEdit: {
      locale: 'it',
      content: { title: 'Triennale e magistrale · Unife' },
    },
  },
  {
    collection: 'milestone',
    key: 'a-cube',
    fields: {
      startedOn: { year: 2023, month: 1 },
      endedOn: { year: 2026, month: 2 },
    },
    localeEdit: {
      locale: 'it',
      content: { title: 'Full Stack Developer · A-Cube' },
    },
  },
  {
    collection: 'milestone',
    key: 'madisoft',
    fields: { startedOn: { year: 2026, month: 3 }, endedOn: null },
    localeEdit: {
      locale: 'it',
      content: { title: 'Software Engineer · Madisoft' },
    },
  },
  {
    collection: 'milestone',
    key: 'progetti-miei',
    fields: { startedOn: { year: 2026, month: 4 }, endedOn: null },
    localeEdit: {
      locale: 'it',
      content: { title: 'Fuori orario: progetti miei' },
    },
  },
]

/**
 * Saves and publishes the seed Home (page, scene, projects, milestones) in
 * one release, unless the Home page is already published (so retries are
 * safe). A seed that does not publish is a bug: it throws.
 */
export async function publishSeedHomeOnce(ctx: MutationCtx, now: number) {
  if ((await findPublishedPointer(ctx, HOME_PAGE)) !== null) {
    return
  }
  const edits = [
    SEED_PAGE,
    SEED_SCENE,
    ...SEED_PROJECTS.map(toDraftEditFromSeedProject),
    ...SEED_MILESTONES,
  ]
  // Different documents: the saves do not touch each other.
  const selection = await Promise.all(
    edits.map(async (edit) => {
      const { revision } = await saveDraftEdit(ctx, edit, now)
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
