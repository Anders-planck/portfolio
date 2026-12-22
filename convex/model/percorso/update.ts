import type { MutationCtx } from '../../_generated/server'
import type { DraftEdit } from '../content/drafts'
import { pickMilestoneContentFields } from '../content/milestone'
import { readPublishedSnapshot } from '../content/pointers'
import { pickProfileContentFields } from '../content/profile'
import { addMissingSeedMetrics } from '../metrics/seed'

/**
 * The edits that bring a Percorso published by an earlier seed up to date with
 * its mockup. Each field changes only while it still holds what that seed
 * wrote (a new field only while empty), so the owner's wording stays.
 */

const OLD_STATS = [
  { label: 'Download/anno · SDK', value: '{{m:sdk-downloads}}' },
  {
    label: 'Download/anno · expo-mutual-tls',
    value: '{{m:expo-mtls-downloads}}',
  },
  { label: 'Lauree', value: 'Università di Ferrara' },
  { label: 'Lingue', value: 'Francese, italiano, inglese' },
]
const NEW_STATS = [
  { label: 'Download/anno · SDK', value: '{{m:sdk-downloads}}' },
  { label: 'Lauree', value: 'Unife' },
  { label: 'Lingue', value: 'FR · IT · EN' },
  {
    label: 'Download/anno · expo-mutual-tls',
    value: '{{m:expo-mtls-downloads}}',
  },
]
const OLD_LANGUAGES = 'Francese madrelingua · italiano · inglese'
const OLD_TITLE = 'Da Ferrara, un passo alla volta.'

/** A step's new copy: the list it replaces and the metric the new one reads. */
const STEPS = [
  {
    key: 'unife',
    title: 'Triennale e magistrale · Unife',
    added: {
      indexLabel: 'Studi',
      percorsoTitle: 'Università di Ferrara',
    },
  },
  {
    key: 'progetti-miei',
    title: 'Fuori orario: progetti miei',
    added: { percorsoTitle: 'Progetti miei, verso una startup' },
    bullets: {
      metric: 'leco-commits',
      from: [
        'LECO: piattaforma learning, Sentry in produzione',
        'Bussola: finanza personale con chat che cita le fonti',
        'Comanda: SaaS per ristoranti, design pronto',
      ],
      to: [
        'LECO: piattaforma learning, {{m:leco-commits}} commit, Sentry in produzione',
        'Bussola: finanza personale con chat che cita le fonti',
        'Comanda: SaaS per ristoranti, design pronto',
      ],
    },
  },
  {
    key: 'madisoft',
    title: 'Software Engineer · Madisoft',
    added: {},
    bullets: {
      metric: 'madisoft-prs',
      from: [
        'Confini tra moduli e accessibilità bloccanti nel lint',
        'Regole e skill per gli agenti AI del frontend',
      ],
      to: [
        '{{m:madisoft-prs}} PR mergiati',
        'Confini tra moduli e accessibilità bloccanti nel lint',
        'Regole e skill per gli agenti AI del frontend',
      ],
    },
  },
]

const isSameList = (first: unknown, second: unknown) =>
  JSON.stringify(first) === JSON.stringify(second)

async function readProfileEdit(ctx: MutationCtx): Promise<DraftEdit | null> {
  const ref = { collection: 'profile', key: 'main' } as const
  const profile = await readPublishedSnapshot(ctx, ref)
  const italian =
    profile?.collection === 'profile'
      ? profile.content.find(({ locale }) => locale === 'it')
      : undefined
  if (italian === undefined) {
    return null
  }
  const copy = pickProfileContentFields(italian)
  const content = {
    ...(copy.percorsoTitle === OLD_TITLE && {
      percorsoTitle: 'Da Ferrara,\nun passo alla volta.',
    }),
    ...(copy.languages === OLD_LANGUAGES && {
      languages: `${OLD_LANGUAGES}.`,
    }),
    ...(isSameList(copy.stats, OLD_STATS) && { stats: NEW_STATS }),
    ...(copy.percorsoOpeningIndexLabel === '' && {
      percorsoOpeningIndexLabel: 'Inizio',
    }),
    ...(copy.percorsoClosingIndexLabel === '' && {
      percorsoClosingIndexLabel: 'Competenze',
    }),
  }
  return Object.keys(content).length === 0
    ? null
    : { ...ref, localeEdit: { locale: 'it', content } }
}

async function readStepEdit(
  ctx: MutationCtx,
  step: (typeof STEPS)[number],
  now: number,
): Promise<DraftEdit | null> {
  const ref = { collection: 'milestone' as const, key: step.key }
  const milestone = await readPublishedSnapshot(ctx, ref)
  const italian =
    milestone?.collection === 'milestone'
      ? milestone.content.find(({ locale }) => locale === 'it')
      : undefined
  if (italian?.title !== step.title) {
    return null
  }
  const copy = pickMilestoneContentFields(italian)
  const isOldList =
    step.bullets !== undefined && isSameList(copy.bullets, step.bullets.from)
  if (isOldList) {
    await addMissingSeedMetrics(ctx, [step.bullets.metric], now)
  }
  const content = {
    ...Object.fromEntries(
      Object.entries(step.added).filter(
        ([field]) => copy[field as keyof typeof step.added] === '',
      ),
    ),
    ...(isOldList && { bullets: step.bullets.to }),
  }
  return Object.keys(content).length === 0
    ? null
    : { ...ref, localeEdit: { locale: 'it', content } }
}

export function readPercorsoEdits(ctx: MutationCtx, now: number) {
  return Promise.all([
    readProfileEdit(ctx),
    ...STEPS.map((step) => readStepEdit(ctx, step, now)),
  ])
}
