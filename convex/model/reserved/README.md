# Reserved terms

Words that must never be published (ADR 0009). The owner types them in Regole; the backend keeps only a salted hash, and no function returns a term or a hash. Functions in `convex/rules.ts`.

## Flow

- **Add / remove**: `rules.addTerm` / `rules.removeTerm` → `terms.ts`. The term is normalized (`normalize.ts`), hashed with `RESERVED_TERMS_SALT` (`matcher.ts`) and inserted in `reservedTermHashes` (or deleted from it). Removing takes the term again, since nothing can be listed. Adding a second spelling of a stored term is `already-present`.
- **Count**: `rules.getRulesOverview` returns `reservedTermCount`; the CMS shows masked chips and that count.
- **Match**: `readReservedTermMatcher` builds a matcher from every stored hash. It is part of the rule context (`content/rulecontext.ts`), so the reserved-term rule (`content/reservedrule.ts`) runs at publish, at a scheduled publish, in the editors' live checks (`content.getDraftFindings`, `notes.getEditableNote`) and in the live-violations query, always on the server. `media.saveAlt` refuses alt with a term (alt is live data) and the upload steps refuse a file name with one (`reserved-term`). The AI assistant (ticket 14) calls the internal query `rules.findReservedTermFields` before it stores an output.
- A finding names the field and locale, never the term.

## Normalization (`normalize.ts`)

Text and terms go through the same steps, so a term written differently still meets its hash:

1. Unicode NFKD, then drop combining marks (accents: `ü` → `u`) and default-ignorable characters (zero-width spaces and joiners, soft hyphens, BOM, the Hangul fillers). NFKD also folds fullwidth letters and ligatures.
2. Split camel case (`ZorpWidget` → `Zorp Widget`), lowercase.
3. Map look-alike letters NFKD leaves alone: Cyrillic and Greek homoglyphs (`а`, `о`, `ρ`, `ь`, `һ`, `σ`, `ς`…) and Latin letters without a decomposition (`ß` → `ss`, `ø` → `o`, `ł` → `l`…).
4. Split into words on anything that is not a letter or a digit (punctuation, spaces, `-`, `_`, `.`, `/`); runs of single characters join (`q u u x`, `q.u.u.x` → `quux`).
5. Text is read in runs of one to `MAX_TERM_WORDS` (4) consecutive words, each run joined without spaces, so `zorp widget`, `zorp-widget` and `zorpwidget` are one form.
6. Simple stemming: one plural `s`, the `n` of a German `-en`, then trailing vowels (`a e i o u y`), never below four characters, so a short term like `quua` stays apart from `quuo` (`quuxbrands`, `quuxbrandi` → `quuxbrand`).
7. Inside each single word (at most 512 characters; a longer unbroken token is not searched) every piece of up to 40 characters, from of 5+ characters is read as a form too, so a term fused into a domain, hashtag or digits is found (`quuxbrandcloud.example`, `quuxbrand2024`). Only a form of 5+ characters matches this way: a shorter term never matches inside another word.

A term is refused when it has no letters or digits, is one character, or has more than `MAX_TERM_WORDS` words. Not handled: digits written for letters (`0` for `o`), a short term (under 5 characters) inside a longer word (`quuxcloud` does not match `quux`); a term split by five or more spaced pieces, translations of a term.

## Hashing (`matcher.ts`)

The stored hash is HMAC-SHA256 keyed by the salt over the normalized form (the salted SHA-256 of ADR 0009), hex. Hashing is synchronous (`@noble/hashes`) and memoized per request, so a publish of many documents or an editor query re-run on every save stays fast.

## Invariants

- `RESERVED_TERMS_SALT` is at least 32 bytes (`model/env.ts`). Changing it orphans every stored hash: the owner enters the terms again.
- With no term stored, nothing needs the salt: a deployment without it still publishes.
- No term is ever committed: tests and fixtures use synthetic ones.
