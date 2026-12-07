/**
 * A word no earlier run left on the site, for an edit a test publishes.
 * Letters only: a numeral would be a free number, which the publish rules
 * block (ADR 0004).
 */
export function createUniqueWord() {
  return Date.now()
    .toString()
    .replace(/\d/g, (numeral) => 'abcdefghij'.charAt(Number(numeral)))
}
