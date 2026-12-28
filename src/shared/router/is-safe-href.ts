/** Web and mail addresses, site paths (`/lavori`, not `//host`) and anchors. */
const SAFE_HREF = /^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i
/** The DEL control character; the others are below the space. */
const DELETE_CODE = 0x7f
const SPACE_CODE = 0x20
const BACKSLASH_CODE = 0x5c
/** A stand-in origin to resolve site paths against (never fetched). */
const SITE_ORIGIN = 'https://site.invalid'

// `URL.parse` is not in every browser the CMS supports; the constructor is.
function parseUrl(href: string, base?: string): URL | null {
  try {
    return new URL(href, base)
  } catch {
    return null
  }
}

/**
 * Whether a visitor can follow `href`, as the publish rule says
 * (`isSafeHref` in `convex/model/notes/inline.ts`, which `src/` cannot
 * import): a web or mail address, an anchor, or a site path that stays on the
 * site. Browsers drop tabs and newlines and read `\` as `/`: never allowed.
 */
export function isSafeHref(href: string): boolean {
  const hasUnsafeCharacter = Array.from({ length: href.length }, (_, index) =>
    href.charCodeAt(index),
  ).some(
    (code) =>
      code < SPACE_CODE || code === DELETE_CODE || code === BACKSLASH_CODE,
  )
  if (!SAFE_HREF.test(href) || hasUnsafeCharacter) {
    return false
  }
  if (href.startsWith('#')) {
    return true
  }
  if (href.startsWith('/')) {
    return parseUrl(href, SITE_ORIGIN)?.origin === SITE_ORIGIN
  }
  return parseUrl(href) !== null
}
