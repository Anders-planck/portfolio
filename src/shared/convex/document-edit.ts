/**
 * One live-save edit to a content-store document, as a CMS editor makes it:
 * some shared fields and/or some fields of the locale on screen.
 */
export interface DocumentEdit<Fields extends object, Content extends object> {
  fields?: Partial<Fields>
  content?: Partial<Content>
}

/**
 * Later edits win field by field. A part neither edit touched stays absent,
 * so a shared-field edit never creates an empty record for the locale.
 */
export function mergeDocumentEdits<
  Fields extends object,
  Content extends object,
>(
  pending: DocumentEdit<Fields, Content> | null,
  next: DocumentEdit<Fields, Content>,
): DocumentEdit<Fields, Content> {
  const fields =
    pending?.fields === undefined && next.fields === undefined
      ? undefined
      : { ...pending?.fields, ...next.fields }
  const content =
    pending?.content === undefined && next.content === undefined
      ? undefined
      : { ...pending?.content, ...next.content }
  return {
    ...(fields === undefined ? {} : { fields }),
    ...(content === undefined ? {} : { content }),
  }
}
