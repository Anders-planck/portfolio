import type { Snapshot } from '../content/snapshot'

/**
 * What the CMS calls a document in its lists (pure): the Italian title (the
 * CMS is in Italian), the owner's name for the Profile, the key of the
 * documents the code names. A document still untitled says so: its key is an
 * internal id.
 */
export function toDocumentTitle(snapshot: Snapshot): string {
  const title = toTitle(snapshot)
  if (title !== '') {
    return title
  }
  return UNTITLED[snapshot.collection] ?? snapshot.key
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
      return snapshot.key
    case 'note':
    case 'project':
    case 'milestone':
      return (
        snapshot.content.find((record) => record.locale === 'it')?.title ?? ''
      )
  }
}
