import type {
  HomeChapter,
  HomeEditorLimits,
  ReadyHome,
} from './home-query-options'

/** Plain rendered prose, as Convex sends text with no metric in it. */
export function toRenderedText(text: string) {
  return [{ kind: 'text' as const, text }]
}

function createChapter(
  key: string,
  title: string,
  section: HomeChapter['section'],
): HomeChapter {
  return {
    key,
    eyebrow: toRenderedText(`Capitolo ${key}`),
    indexLabel: toRenderedText(`Capitolo ${key}`),
    title: toRenderedText(title),
    body: toRenderedText(''),
    ctas: [],
    scrollShare: 15,
    blockPose: {
      yawDeg: 0,
      turnDeg: 0,
      scale: 1,
      arrangement: 'block',
      stageOffset: { xRem: 0, yRem: 0 },
      turnEasing: 'linear',
    },
    section,
  }
}

type HomeFace = ReadyHome['faces'][number]

function createFace(
  key: string,
  label: string,
  projectTitle: string,
  colorToken: HomeFace['colorToken'],
): HomeFace {
  return {
    key,
    label: toRenderedText(label),
    year: 2026,
    colorToken,
    projectKey: null,
    projectTitle: toRenderedText(projectTitle),
  }
}

const FACES: ReadyHome['faces'] = [
  createFace('frontend', 'Frontend', 'Madisoft', 'surface'),
  createFace('backend', 'Backend', 'SDK e-receipts', 'blue'),
  createFace('mobile', 'Mobile nativo', 'Expo Mutual TLS', 'accent'),
  createFace('ai', 'AI controllata', 'Pizzeria', 'orange'),
]

/** A published Home in Italian with one chapter of each source. */
export const READY_HOME: ReadyHome = {
  status: 'ready',
  shownLocale: 'it',
  chapters: [
    {
      ...createChapter('hero', 'Software Engineer.', {
        kind: 'profile',
        statusLabel: toRenderedText('Software Engineer · Ferrara'),
        isAvailable: true,
        availabilityLabel: toRenderedText('Disponibile'),
      }),
      body: toRenderedText('Frontend e full-stack in TypeScript.'),
      ctas: [{ label: toRenderedText('Tutti i lavori'), href: '/lavori' }],
    },
    createChapter('discipline', 'Gli strati.', {
      kind: 'faces',
      faces: FACES,
    }),
    createChapter('lavori', 'Ogni lastra è un progetto.', {
      kind: 'projects',
      slabs: [
        {
          key: 'sdk',
          title: toRenderedText('SDK e-receipts'),
          line: [
            {
              kind: 'metric',
              key: 'sdk-downloads',
              text: '8.489',
              verifiedAt: 1,
            },
            { kind: 'text', text: ' download' },
          ],
          kind: 'open-source',
          year: 2026,
          colorToken: 'blue',
        },
      ],
    }),
    createChapter('ai', 'Gli agenti propongono.', {
      kind: 'page',
      points: [toRenderedText('Errori di architettura')],
    }),
    createChapter('percorso', 'Da Ferrara.', {
      kind: 'milestones',
      milestones: [
        {
          key: 'madisoft',
          startedOn: { year: 2026, month: 3 },
          endedOn: null,
          title: [
            { kind: 'unavailable', key: 'gone' },
            { kind: 'text', text: ' Software Engineer' },
          ],
        },
      ],
    }),
    createChapter('contatti', 'Parliamo.', {
      kind: 'contacts',
      email: 'anders@example.com',
      contactLabel: toRenderedText('Scrivimi'),
      links: [
        {
          label: toRenderedText('GitHub'),
          href: 'https://github.com/Anders-planck',
        },
      ],
    }),
  ],
  faces: FACES,
  block: {
    size: 'medium',
    perspective: 'distant',
    tiltDeg: 14,
    drag: { isEnabled: true, pitchLimitDeg: 20 },
    pointerFollow: {
      isEnabled: true,
      yawDeg: 30,
      pitchDeg: 10,
      afterTurnDeg: 6,
    },
  },
}

/** The limits `home.getEditorLimits` answers (the server's `page.ts`, `scene.ts`). */
export const HOME_EDITOR_LIMITS: HomeEditorLimits = {
  scrollShare: { min: 1, max: 100 },
  chapterSources: [
    'profile',
    'faces',
    'projects',
    'page',
    'milestones',
    'contacts',
  ],
  chapterLabelMaxLength: 24,
  scene: {
    sizes: ['small', 'medium', 'large'],
    perspectives: ['normal', 'midrange', 'distant'],
    tiltsDeg: [0, 7, 14, 21, 28],
    arrangements: ['block', 'disassemble', 'gallery'],
    turnEasings: ['linear', 'out'],
    year: { min: 1990, max: 2099 },
    faceLabelMaxLength: 24,
    turnDeg: { min: -360, max: 360, step: 5 },
    scale: { min: 0.3, max: 1.5, step: 0.01 },
    stageOffsetRem: { min: -40, max: 40, step: 0.5 },
    pitchLimitDeg: { min: 0, max: 40 },
    yawDeg: { min: 0, max: 45 },
    pitchDeg: { min: 0, max: 20 },
    afterTurnDeg: { min: 0, max: 20 },
  },
  slabCount: 5,
}
