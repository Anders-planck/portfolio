/**
 * Writing one text of a locale's content, named by its field path (pure):
 * the one place that turns `stats.0.label` or `chapters.hero.title` into a
 * change. The locale's record is copied with that text replaced and nothing
 * else touched, so editing a field never stores another as empty.
 */

type Stored =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly Stored[]
  | { readonly [name: string]: Stored }

/**
 * Properties that identify or address a part and are never translated: they
 * stay as the source has them when the locale needs a new entry.
 */
const KEPT_PROPERTIES = ['chapterKey', 'faceKey', 'href']

/** Properties that name an entry of a list, so a path can say `chapters.hero`. */
const KEY_PROPERTIES = ['chapterKey', 'faceKey']

function isRecord(value: Stored): value is { readonly [name: string]: Stored } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A copy of a source entry with every text emptied, as a new entry starts. */
function toBlankEntry(value: Stored): Stored {
  if (typeof value === 'string') {
    return ''
  }
  if (Array.isArray(value)) {
    return value.map((entry: Stored) => toBlankEntry(entry))
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([name, entry]) => [
        name,
        KEPT_PROPERTIES.includes(name) ? entry : toBlankEntry(entry),
      ]),
    )
  }
  return value
}

/** Where `step` points in a list: a position, or the entry with that key. */
function findStep(list: readonly Stored[], step: string): number {
  if (/^\d+$/.test(step)) {
    return Number(step)
  }
  return list.findIndex(
    (entry) =>
      isRecord(entry) &&
      KEY_PROPERTIES.some((property) => entry[property] === step),
  )
}

function withTextInList(
  current: Stored,
  source: readonly Stored[],
  [step, ...rest]: readonly [string, ...string[]],
  text: string,
): Stored {
  const sourcePosition = findStep(source, step)
  const sourceEntry = source[sourcePosition]
  if (sourceEntry === undefined) {
    return null
  }
  const list = Array.isArray(current) ? [...(current as Stored[])] : []
  const found = findStep(list, step)
  // An entry the locale lacks is added after the ones it has: positions of
  // a list are filled in order, a keyed entry goes at the end.
  const position = found === -1 ? list.length : found
  const entries = Array.from(
    { length: Math.max(list.length, position + 1) },
    (_, at) =>
      list[at] ??
      toBlankEntry(at === position ? sourceEntry : (source[at] ?? sourceEntry)),
  )
  const written = withTextInStored(entries[position], sourceEntry, rest, text)
  return written === null
    ? null
    : entries.map((entry, at) => (at === position ? written : entry))
}

function withTextInStored(
  current: Stored,
  source: Stored,
  path: readonly string[],
  text: string,
): Stored {
  const [step, ...rest] = path
  if (step === undefined) {
    return typeof source === 'string' ? text : null
  }
  if (Array.isArray(source)) {
    return withTextInList(current, source, [step, ...rest], text)
  }
  if (!isRecord(source) || source[step] === undefined) {
    return null
  }
  const blank = toBlankEntry(source)
  const base = isRecord(current) ? current : isRecord(blank) ? blank : {}
  const written = withTextInStored(base[step], source[step], rest, text)
  return written === null ? null : { ...base, [step]: written }
}

/**
 * `current` (a locale's content) with the text at `path` replaced, or null
 * when the source (the Italian content) has no such text. Parts the locale
 * lacks (a chapter, a list entry) are created blank in the source's shape,
 * keeping their keys and addresses, with only the written text filled in.
 */
export function withTextAtPath<Content extends object>(
  current: Content,
  source: Content,
  path: readonly string[],
  text: string,
): Content | null {
  const written = withTextInStored(
    current as Stored,
    source as Stored,
    path,
    text,
  )
  return isRecord(written) ? (written as Content) : null
}
