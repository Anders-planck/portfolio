/**
 * The address of Home's preview: `?token=…`, a signed preview token from
 * the CMS. A missing token is an empty one, which the backend refuses.
 */
export function toHomePreviewSearch(search: Record<string, unknown>) {
  return { token: typeof search.token === 'string' ? search.token : '' }
}
