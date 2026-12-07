import type { ProjectRow } from '../../entities/project/project-draft'

/** A filter of the Progetti list: every kind, or one. */
export type KindFilter = 'all' | ProjectRow['kind']

/** The rows a kind filter shows, in project order. */
export function filterRowsByKind(
  rows: readonly ProjectRow[],
  filter: KindFilter,
): ProjectRow[] {
  return filter === 'all'
    ? [...rows]
    : rows.filter((row) => row.kind === filter)
}

/** The kinds the rows have, for the filter's choices (in the editor's order). */
export function toKindsOfRows(
  rows: readonly ProjectRow[],
  kindOrder: readonly ProjectRow['kind'][],
): ProjectRow['kind'][] {
  return kindOrder.filter((kind) => rows.some((row) => row.kind === kind))
}

/** The drafts that are not live as they are, in project order. */
function listChangedRows(rows: readonly ProjectRow[]) {
  return rows.filter((row) => row.publication !== 'published')
}

/**
 * What "Pubblica le modifiche" publishes: every project not yet live as its
 * draft is, each at the revision the owner saw in the list, except the ones
 * with blocking findings (they would stop the whole release, so they wait
 * and are listed apart).
 */
export function toSelectionOfChangedRows(rows: readonly ProjectRow[]) {
  return listChangedRows(rows)
    .filter((row) => row.blockCount === 0)
    .map((row) => ({
      collection: 'project' as const,
      key: row.key,
      revision: row.revision,
    }))
}

/** The changed drafts left out of the publish because a rule blocks them. */
export function toBlockedChangedRows(rows: readonly ProjectRow[]) {
  return listChangedRows(rows).filter((row) => row.blockCount > 0)
}
