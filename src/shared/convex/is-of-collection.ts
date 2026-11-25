/**
 * Whether a content-store document (or draft) belongs to `collection`. The
 * store's reads answer for any collection, so a page narrows the answer to
 * the one it asked for.
 */
export function isOfCollection<
  Document extends { collection: string },
  Collection extends Document['collection'],
>(
  document: Document,
  collection: Collection,
): document is Extract<Document, { collection: Collection }> {
  return document.collection === collection
}
