import type { DraftEdit } from '../content/drafts'

/**
 * The seed steps of the career path, only from verified copy in the
 * `Percorso` and `cms-profilo` mockups (PLAN → Seed content), in Italian.
 * Left out on purpose, for the owner to add in the CMS: every figure the
 * Fonti mockup does not list ("quasi 4 anni", "9 progetti", the first pull
 * request's number), the employer's product and domain (its step carries the
 * employer's name and the method only) and the length of the first months at
 * A-Cube (a number word).
 * Figures that exist as metrics are references `{{m:key}}` (ADR 0004); they
 * need the seed metrics (`model/metrics/seed.ts`) to exist first.
 * The faces follow the mockup: Madisoft, A-Cube, Unife, then the owner's
 * own projects.
 */
export const SEED_MILESTONES: readonly DraftEdit[] = [
  {
    collection: 'milestone',
    key: 'unife',
    fields: {
      startedOn: { year: 2020, month: null },
      endedOn: { year: 2025, month: null },
      faceNumber: 3,
    },
    localeEdit: {
      locale: 'it',
      content: {
        title: 'Triennale e magistrale · Unife',
        faceLabel: 'Unife',
        indexLabel: 'Studi',
        percorsoTitle: 'Università di Ferrara',
        note: 'Triennale in Informatica ed Elettronica, poi magistrale in Ingegneria Informatica e dell’Automazione.',
        bullets: [
          'Triennale 2020–2023',
          'Magistrale 2023–2025, in parallelo al lavoro',
        ],
        tags: ['Informatica', 'Automazione'],
      },
    },
  },
  {
    collection: 'milestone',
    key: 'a-cube',
    fields: {
      startedOn: { year: 2023, month: 1 },
      endedOn: { year: 2026, month: 2 },
      faceNumber: 2,
    },
    localeEdit: {
      locale: 'it',
      content: {
        title: 'Full Stack Developer · A-Cube',
        faceLabel: 'A-Cube',
        note: 'I primi mesi in parallelo alla triennale.',
        bullets: [
          'SDK e-receipts: {{m:sdk-commits}} commit, {{m:sdk-downloads}} download/anno',
          'expo-mutual-tls: Swift e Kotlin, {{m:expo-mtls-downloads}} download/anno',
          'Interfacce PSD2 e un’app Stripe in repo privati',
        ],
        tags: ['TypeScript', 'React Native', 'PHP/Symfony'],
      },
    },
  },
  {
    collection: 'milestone',
    key: 'madisoft',
    fields: {
      startedOn: { year: 2026, month: 3 },
      endedOn: null,
      faceNumber: 1,
    },
    localeEdit: {
      locale: 'it',
      content: {
        title: 'Software Engineer · Madisoft',
        faceLabel: 'Madisoft',
        note: 'Responsabile del frontend.',
        bullets: [
          '{{m:madisoft-prs}} PR mergiati',
          'Confini tra moduli e accessibilità bloccanti nel lint',
          'Regole e skill per gli agenti AI del frontend',
        ],
        tags: ['React', 'RTK Query', 'Vitest', 'Symfony'],
      },
    },
  },
  {
    collection: 'milestone',
    key: 'progetti-miei',
    fields: {
      startedOn: { year: 2026, month: 4 },
      endedOn: null,
      faceNumber: 4,
    },
    localeEdit: {
      locale: 'it',
      content: {
        title: 'Fuori orario: progetti miei',
        faceLabel: 'Progetti miei',
        percorsoTitle: 'Progetti miei, verso una startup',
        note: 'La sera e nel weekend, fuori dall’orario di lavoro.',
        bullets: [
          'LECO: piattaforma learning, {{m:leco-commits}} commit, Sentry in produzione',
          'Bussola: finanza personale con chat che cita le fonti',
          'Comanda: SaaS per ristoranti, design pronto',
        ],
        tags: ['Laravel', 'TanStack', 'FastAPI', 'GCP'],
      },
    },
  },
]
