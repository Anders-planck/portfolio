/**
 * How text and reserved terms are compared (pure, ADR 0009): both are turned
 * into the same normalized forms, so a term written with other case,
 * accents, punctuation, look-alike letters, invisible characters, spacing
 * or a simple plural still meets its stored hash. README has the steps.
 */

/** The longest term, in words; text is read in runs of up to as many. */
export const MAX_TERM_WORDS = 4

/** A one-character term would be found in almost any text. */
const MIN_TERM_LENGTH = 2

/** A plural `s` is never cut from a word shorter than this. */
const MIN_PLURAL_STEM_LENGTH = 3

/**
 * Trailing vowels are never cut below this: a three-letter stem would make
 * a term like `casa` block `caso`, `casi` and every other word that begins
 * the same.
 */
const MIN_VOWEL_STEM_LENGTH = 4

/**
 * Only a term whose stored form is at least this long is also found inside
 * a longer token (`quuxbrandcloud.example`, `#quuxbrandlove`); a shorter
 * one would block common words that merely contain it.
 */
const MIN_EMBEDDED_TERM_LENGTH = 5

/** A term is at most four words, so no longer piece of a token is read. */
const MAX_EMBEDDED_PIECE_LENGTH = 40

/** Longer tokens (data URIs, hashes) are not searched inside. */
const MAX_EMBEDDING_TOKEN_LENGTH = 512

/**
 * Letters NFKD leaves alone that read as Latin ones: Cyrillic and Greek
 * look-alikes and Latin letters without a decomposition (lowercase only,
 * applied after lowercasing).
 */
const LOOK_ALIKES: ReadonlyMap<string, string> = new Map([
  ['а', 'a'],
  ['в', 'b'],
  ['е', 'e'],
  ['і', 'i'],
  ['ј', 'j'],
  ['к', 'k'],
  ['м', 'm'],
  ['н', 'h'],
  ['о', 'o'],
  ['п', 'n'],
  ['р', 'p'],
  ['с', 'c'],
  ['т', 't'],
  ['у', 'y'],
  ['х', 'x'],
  ['ѕ', 's'],
  ['ԁ', 'd'],
  ['ԛ', 'q'],
  ['ԝ', 'w'],
  ['ӏ', 'l'],
  ['α', 'a'],
  ['β', 'b'],
  ['ε', 'e'],
  ['ζ', 'z'],
  ['η', 'n'],
  ['ι', 'i'],
  ['κ', 'k'],
  ['μ', 'u'],
  ['ν', 'v'],
  ['ο', 'o'],
  ['ρ', 'p'],
  ['τ', 't'],
  ['υ', 'u'],
  ['χ', 'x'],
  ['ω', 'w'],
  ['ß', 'ss'],
  ['æ', 'ae'],
  ['œ', 'oe'],
  ['ø', 'o'],
  ['ł', 'l'],
  ['đ', 'd'],
  ['ð', 'd'],
  ['þ', 'th'],
  ['ı', 'i'],
  ['ɡ', 'g'],
  ['ɑ', 'a'],
  ['ь', 'b'],
  ['һ', 'h'],
  ['ү', 'y'],
  ['ѵ', 'v'],
  ['ѡ', 'w'],
  ['ԍ', 'g'],
  ['ӕ', 'ae'],
  // Greek sigmas: JS lowercases a capital sigma ending a word to `ς`.
  ['σ', 'o'],
  ['ς', 'c'],
  ['ϲ', 'c'],
  ['ϳ', 'j'],
])

// Default-ignorable code points include the Hangul fillers (U+115F, U+1160,
// U+3164, U+FFA0), which draw nothing but are letters, not format characters.
const MARKS_AND_INVISIBLES = /[\p{M}\p{Cf}\p{Default_Ignorable_Code_Point}]/gu
const CAMEL_CASE_BOUNDARY = /(\p{Ll})(\p{Lu})/gu
const NON_WORD = /[^\p{L}\p{N}]+/u
const TRAILING_VOWEL = /[aeiouy]$/

export type ReservedTermForm =
  | { kind: 'form'; form: string }
  | { kind: 'refused'; reason: 'empty' | 'too-short' | 'too-many-words' }

/** The one form a term is stored as (hashed), or why it cannot be one. */
export function toReservedTermForm(term: string): ReservedTermForm {
  const words = toNormalizedWords(term)
  const joined = words.join('')
  if (joined === '') {
    return { kind: 'refused', reason: 'empty' }
  }
  if (joined.length < MIN_TERM_LENGTH) {
    return { kind: 'refused', reason: 'too-short' }
  }
  if (words.length > MAX_TERM_WORDS) {
    return { kind: 'refused', reason: 'too-many-words' }
  }
  return { kind: 'form', form: toStem(joined) }
}

/**
 * Every form a term could take in `text`: each run of one to
 * `MAX_TERM_WORDS` consecutive words, joined and stemmed like a term.
 */
export function toReservedForms(text: string): Set<string> {
  const words = toNormalizedWords(text)
  const runForms = words.flatMap((_word, start) =>
    Array.from(
      { length: Math.min(MAX_TERM_WORDS, words.length - start) },
      (_run, extra) => toStem(words.slice(start, start + extra + 1).join('')),
    ),
  )
  return new Set([...runForms, ...toEmbeddedForms(words)])
}

/**
 * Forms of the pieces inside each word, for a term fused into a longer
 * token. Only pieces that stem to `MIN_EMBEDDED_TERM_LENGTH` or more
 * characters count, so a short term never matches inside another word.
 */
function toEmbeddedForms(words: readonly string[]): string[] {
  return [...new Set(words)]
    .filter((word) => word.length <= MAX_EMBEDDING_TOKEN_LENGTH)
    .flatMap((word) =>
      Array.from({ length: word.length }, (_char, start) =>
        Array.from(
          { length: Math.min(word.length - start, MAX_EMBEDDED_PIECE_LENGTH) },
          (_piece, extra) => word.slice(start, start + extra + 1),
        ),
      ).flat(),
    )
    .filter((piece) => piece.length >= MIN_EMBEDDED_TERM_LENGTH)
    .map(toStem)
    .filter((form) => form.length >= MIN_EMBEDDED_TERM_LENGTH)
}

function toNormalizedWords(text: string): string[] {
  const lowered = text
    .normalize('NFKD')
    .replace(MARKS_AND_INVISIBLES, '')
    .replace(CAMEL_CASE_BOUNDARY, '$1 $2')
    .toLowerCase()
  const plain = Array.from(
    lowered,
    (char) => LOOK_ALIKES.get(char) ?? char,
  ).join('')
  return joinSpacedLetters(plain.split(NON_WORD).filter((word) => word !== ''))
}

/** `q u u x` and `q.u.u.x` are one word: runs of single characters join. */
function joinSpacedLetters(words: string[]): string[] {
  const runs = words.reduce<string[][]>((grouped, word) => {
    const lastRun = grouped.at(-1)
    if (
      lastRun !== undefined &&
      word.length === 1 &&
      lastRun[0]?.length === 1
    ) {
      return [...grouped.slice(0, -1), [...lastRun, word]]
    }
    return [...grouped, [word]]
  }, [])
  return runs.map((run) => run.join(''))
}

/**
 * A simple stemmer for the four site languages: drops one plural `s`, the
 * `n` of a German `-en`, then trailing vowels (Italian and Spanish endings,
 * English `-e`, `-y`), never below `MIN_VOWEL_STEM_LENGTH` characters.
 */
function toStem(word: string): string {
  const withoutPlural = dropEndingIfLong(word, 's')
  const withoutEn = withoutPlural.endsWith('en')
    ? dropEndingIfLong(withoutPlural, 'n')
    : withoutPlural
  return dropTrailingVowels(withoutEn)
}

function dropTrailingVowels(word: string): string {
  return word.length > MIN_VOWEL_STEM_LENGTH && TRAILING_VOWEL.test(word)
    ? dropTrailingVowels(word.slice(0, -1))
    : word
}

function dropEndingIfLong(word: string, ending: string): string {
  return word.length > MIN_PLURAL_STEM_LENGTH && word.endsWith(ending)
    ? word.slice(0, -ending.length)
    : word
}
