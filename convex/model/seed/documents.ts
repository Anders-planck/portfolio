import { SEED_PROFILE } from '../content/seed'
import type { DocumentRef } from '../content/snapshot'
import { HOME_PAGE, HOME_SCENE } from '../home/read'
import { SEED_NOTE } from '../notes/seed'
import { SEED_MILESTONES } from '../percorso/seed'
import { SEED_PROJECTS } from '../projects/seed'

/** The Home documents the seed translates (`seed:updateSeedHome`). */
export const SEED_HOME_DOCUMENTS: readonly DocumentRef[] = [
  HOME_PAGE,
  HOME_SCENE,
]

/** The seed note (`seed:publishSeedNote`). */
export const SEED_NOTE_DOCUMENT: DocumentRef = {
  collection: 'note',
  key: SEED_NOTE.key,
}

/** The other documents the seed translates (`seed:updateSeedPages`). */
export const SEED_PAGE_DOCUMENTS: readonly DocumentRef[] = [
  { collection: 'profile', key: SEED_PROFILE.key },
  ...SEED_MILESTONES.map(({ collection, key }) => ({ collection, key })),
  ...SEED_PROJECTS.map(({ key }) => ({ collection: 'project' as const, key })),
  SEED_NOTE_DOCUMENT,
]

/** Every document the seed translates. */
export const SEED_DOCUMENTS: readonly DocumentRef[] = [
  ...SEED_HOME_DOCUMENTS,
  ...SEED_PAGE_DOCUMENTS,
]
