import type { MutationCtx } from '../../_generated/server'
import type { DraftEdit } from '../content/drafts'
import { pickMilestoneContentFields } from '../content/milestone'
import { readPublishedSnapshot } from '../content/pointers'
import { pickProfileContentFields } from '../content/profile'
import { SEED_PROFILE } from '../content/seed'
import { SEED_MILESTONES } from './seed'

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
const OLD_LANGUAGES = 'Francese madrelingua · italiano · inglese'
const OLD_TITLE = 'Da Ferrara, un passo alla volta.'
/** It spoke of the Block: the immersive layout now adds that itself. */
const OLD_LEAD =
  'Aziende, lauree e i miei progetti fuori orario. Scorri: ogni tappa è una faccia del blocco.'

/** The fields a step lacked, and the list the earlier seed gave it. */
const STEPS = [
  { key: 'unife', added: ['indexLabel', 'percorsoTitle'] },
  {
    key: 'progetti-miei',
    added: ['percorsoTitle'],
    oldBullets: [
      'LECO: piattaforma learning, Sentry in produzione',
      'Bussola: finanza personale con chat che cita le fonti',
      'Comanda: SaaS per ristoranti, design pronto',
    ],
  },
  {
    key: 'madisoft',
    added: [],
    oldBullets: [
      'Confini tra moduli e accessibilità bloccanti nel lint',
      'Regole e skill per gli agenti AI del frontend',
    ],
  },
] as const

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
  const seeded = SEED_PROFILE.localeEdit.content
  const content = {
    ...(copy.percorsoTitle === OLD_TITLE && {
      percorsoTitle: seeded.percorsoTitle,
    }),
    ...(copy.percorsoLead === OLD_LEAD && {
      percorsoLead: seeded.percorsoLead,
    }),
    ...(copy.languages === OLD_LANGUAGES && {
      languages: seeded.languages,
    }),
    ...(isSameList(copy.stats, OLD_STATS) && { stats: seeded.stats }),
    ...(copy.percorsoOpeningIndexLabel === '' && {
      percorsoOpeningIndexLabel: seeded.percorsoOpeningIndexLabel,
    }),
    ...(copy.percorsoClosingIndexLabel === '' && {
      percorsoClosingIndexLabel: seeded.percorsoClosingIndexLabel,
    }),
  }
  return Object.keys(content).length === 0
    ? null
    : { ...ref, localeEdit: { locale: 'it', content } }
}

async function readStepEdit(
  ctx: MutationCtx,
  step: (typeof STEPS)[number],
): Promise<DraftEdit | null> {
  const ref = { collection: 'milestone' as const, key: step.key }
  const seed = SEED_MILESTONES.find(({ key }) => key === step.key)
  const seeded =
    seed?.collection === 'milestone' ? seed.localeEdit?.content : undefined
  const milestone = await readPublishedSnapshot(ctx, ref)
  const italian =
    milestone?.collection === 'milestone'
      ? milestone.content.find(({ locale }) => locale === 'it')
      : undefined
  if (italian === undefined || italian.title !== seeded?.title) {
    return null
  }
  const copy = pickMilestoneContentFields(italian)
  const isOldList =
    'oldBullets' in step && isSameList(copy.bullets, step.oldBullets)
  const content = {
    ...Object.fromEntries(
      step.added
        .filter((field) => copy[field] === '')
        .map((field) => [field, seeded[field]]),
    ),
    ...(isOldList && { bullets: seeded.bullets }),
  }
  return Object.keys(content).length === 0
    ? null
    : { ...ref, localeEdit: { locale: 'it', content } }
}

export function readPercorsoEdits(ctx: MutationCtx) {
  return Promise.all([
    readProfileEdit(ctx),
    ...STEPS.map((step) => readStepEdit(ctx, step)),
  ])
}
