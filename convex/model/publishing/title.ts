import type { Snapshot } from '../content/snapshot'

/**
 * What the CMS calls a document in its lists (pure): the Italian title (the
 * CMS is in Italian), the owner's name for the Profile, the CMS's own name
 * for the documents the code names. A document still untitled says so: its
 * key is an internal id.
 */
export function toDocumentTitle(snapshot: Snapshot): string {
  const fixed = toFixedTitle(snapshot.collection, snapshot.key)
  if (fixed !== null) {
    return fixed
  }
  const title = toTitle(snapshot)
  if (title !== '') {
    return title
  }
  return UNTITLED[snapshot.collection] ?? snapshot.key
}

/** The name of a document the code names (no title of its own), else null. */
export function toFixedTitle(
  collection: Snapshot['collection'],
  key: string,
): string | null {
  switch (collection) {
    case 'page':
      return `Pagina · ${key === 'home' ? 'Home' : key}`
    case 'scene':
      return 'Scena 3D'
    case 'appearance':
      return 'Tema e animazioni'
    case 'siteSettings':
      return 'Navigazione e SEO'
    default:
      return null
  }
}

const UNTITLED: Partial<Record<Snapshot['collection'], string>> = {
  profile: 'Profilo senza nome',
  note: 'Nota senza titolo',
  project: 'Progetto senza titolo',
  milestone: 'Tappa senza titolo',
}

function toTitle(snapshot: Snapshot): string {
  switch (snapshot.collection) {
    case 'profile':
      return snapshot.fields.name
    case 'page':
    case 'scene':
    case 'appearance':
    case 'siteSettings':
      // Named above, by `toFixedTitle`.
      return ''
    case 'note':
    case 'project':
    case 'milestone':
      return (
        snapshot.content.find((record) => record.locale === 'it')?.title ?? ''
      )
  }
}
