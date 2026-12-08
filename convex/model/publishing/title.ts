import type { Snapshot } from '../content/snapshot'

/**
 * What the CMS calls a document in its lists (pure): the Italian title (the
 * CMS is in Italian), the owner's name for the Profile, else the key.
 */
export function toDocumentTitle(snapshot: Snapshot): string {
  const title = toTitle(snapshot)
  return title === '' ? snapshot.key : title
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
