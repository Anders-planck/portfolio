/** One step of a seed project's architecture, in any locale. */
export const step = (title: string, detail: string, isEmphasis = false) => ({
  title,
  detail,
  isEmphasis,
})
