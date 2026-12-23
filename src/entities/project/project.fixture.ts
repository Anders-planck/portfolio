import type { ProjectContent, ProjectFields, ProjectRow } from './project-draft'
import type { ProjectCard, ReadyProject } from './project-query-options'

/** Plain rendered text, as Convex sends prose without references. */
export function toRenderedText(text: string) {
  return [{ kind: 'text' as const, text }]
}

/** A ready project page: the Expo module, public, with all links. */
export const READY_PROJECT: ReadyProject = {
  status: 'ready',
  key: 'expo',
  fallbackLocale: null,
  kind: 'open-source',
  stage: 'production',
  colorToken: 'teal',
  tagColorToken: '',
  lastStepColorToken: '',
  isReserved: false,
  startedOn: { year: 2025, month: 11 },
  endedOn: null,
  organization: '',
  title: toRenderedText('Expo Mutual TLS'),
  subtitle: toRenderedText('Un modulo Expo con certificato client.'),
  line: toRenderedText('Swift e Kotlin, una sola API'),
  proof: toRenderedText('pacchetto npm'),
  whenText: toRenderedText(''),
  sourceText: toRenderedText(''),
  stats: [
    {
      label: toRenderedText('download npm'),
      value: [
        { kind: 'metric', key: 'downloads', text: '2.150', verifiedAt: 0 },
      ],
    },
  ],
  problemTitle: toRenderedText('Un certificato client, anche da React Native'),
  problem: toRenderedText(
    'Serviva un modulo con la stessa API su iOS e Android.',
  ),
  architecture: [
    {
      title: toRenderedText('Modulo nativo'),
      detail: toRenderedText('Un modulo per ogni sistema.'),
      isEmphasis: true,
    },
    {
      title: toRenderedText('API TypeScript'),
      detail: toRenderedText('Una sola API.'),
      isEmphasis: false,
    },
  ],
  architectureNote: toRenderedText('Nessun fallback in chiaro.'),
  aiProduct: toRenderedText('Nessuna AI nel prodotto.'),
  aiDev: toRenderedText('Revisione del codice nativo.'),
  limits: [toRenderedText('Solo Expo.')],
  learned: toRenderedText('Le API native cambiano.'),
  aiShare: {
    label: toRenderedText('dei commit con Claude Code'),
    count: '9',
    total: '157',
    ratio: 9 / 157,
  },
  links: {
    repo: 'https://github.com/example/expo-mtls',
    npm: 'https://www.npmjs.com/package/expo-mtls',
    live: null,
  },
  position: { index: 3, total: 9 },
  previous: {
    key: 'sdk',
    title: toRenderedText('SDK e-receipts'),
    subtitle: toRenderedText('Un SDK per le ricevute.'),
    colorToken: 'blue',
    year: 2025,
  },
  next: {
    key: 'pizzeria',
    title: toRenderedText('Ordini da QR'),
    subtitle: toRenderedText('Ordini al tavolo.'),
    colorToken: 'orange',
    year: 2026,
  },
  seo: { title: toRenderedText(''), description: toRenderedText('') },
}

export const PROJECT_CARDS: ProjectCard[] = [
  {
    key: 'sdk',
    title: toRenderedText('SDK e-receipts'),
    line: toRenderedText('TypeScript per Node e React Native'),
    proof: toRenderedText('pacchetto npm'),
    kind: 'open-source',
    stage: 'production',
    colorToken: 'blue',
    year: 2025,
    organization: '',
  },
  {
    key: 'pizzeria',
    title: toRenderedText('Ordini da QR'),
    line: toRenderedText('Ordini al tavolo'),
    proof: toRenderedText('in uso'),
    kind: 'client',
    stage: 'production',
    colorToken: 'orange',
    year: 2024,
    organization: '',
  },
]

export const PROJECT_FIELDS: ProjectFields = {
  order: 1,
  kind: 'open-source',
  stage: 'production',
  visibility: 'public',
  colorToken: 'teal',
  tagColorToken: '',
  lastStepColorToken: '',
  isHidden: false,
  startedOn: { year: 2025, month: 11 },
  endedOn: null,
  organization: '',
  links: { repo: '', npm: '', live: '' },
  aiShare: { countMetricKey: '', totalMetricKey: '' },
}

export const PROJECT_CONTENT: ProjectContent = {
  title: 'Expo Mutual TLS',
  line: 'Un modulo Expo',
  proof: 'pacchetto npm',
  subtitle: 'Un modulo Expo con certificato client.',
  whenText: '',
  sourceText: '',
  stats: [{ label: 'download npm', value: '{{m:downloads}}' }],
  problemTitle: 'Un certificato client',
  problem: 'Serviva un modulo.',
  architecture: [
    { title: 'Modulo nativo', detail: 'Uno per sistema.', isEmphasis: false },
  ],
  architectureNote: '',
  aiProduct: 'Nessuna AI.',
  aiDev: 'Revisione.',
  aiShareLabel: '',
  limits: ['Solo Expo.'],
  learned: '',
  seoTitle: '',
  seoDescription: '',
  seoSlug: '',
}

export const PROJECT_ROWS: ProjectRow[] = [
  {
    key: 'sdk',
    title: 'SDK e-receipts',
    order: 1,
    kind: 'open-source',
    stage: 'production',
    visibility: 'public',
    isHidden: false,
    colorToken: 'blue',
    startedOn: { year: 2025, month: null },
    endedOn: { year: 2026, month: null },
    proof: [{ kind: 'text', text: '12.000 download/anno' }],
    locales: ['it', 'en'],
    publication: 'published',
    revision: 3,
    blockCount: 0,
    warnCount: 0,
  },
  {
    key: 'madisoft',
    title: 'Gestionale',
    order: 2,
    kind: 'work',
    stage: 'production',
    visibility: 'reserved',
    isHidden: false,
    colorToken: 'surface',
    startedOn: { year: 2026, month: 3 },
    endedOn: null,
    proof: [],
    locales: ['it'],
    publication: 'changed',
    revision: 4,
    blockCount: 1,
    warnCount: 0,
  },
]
