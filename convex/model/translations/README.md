# Translations

Domain code behind `convex/translations.ts` (ticket 13): the matrix of every draft document by locale, side-by-side editing, review state and the glossary. Every function is the owner's (ADR 0005). The functions there are thin: read, compute, write.

## Flow

- **Fields** (`fields.ts`): a document's translatable texts as `field path -> text` per locale (`toTranslationFields`): prose fields, list entries (`stats.0.label`, `chapters.<chapterKey>.title`, `faces.<faceKey>.label`) and a note's body as ONE raw Markdown field. Italian is the source (`SOURCE_LOCALE`); a field only a locale has is not a row, there is nothing to translate it from.
- **State** (`status.ts`, pure): per (document, locale, field) a mark `{field, sourceHash, textHash, state}` is stored. The derived state is `missing` (blank text), else `to-review` (no mark, or the text changed after the mark), else `stale` (the Italian source hash differs from the mark's `sourceHash`), else the mark's own state. Hashes are SHA-256 and only detect change.
- **Matrix and document** (`overview.ts`, `document.ts`, `rows.ts`): `getOverview` gives each draft document a tally per locale; `getDocument` gives the rows of one document in one locale with the draft `revision` they were read at.
- **Save** (`save.ts`, `translationedit.ts`, `textpath.ts`): `saveText` writes ONE text. `toTranslationEdit` builds the edit that carries only the top-level field the text sits in, and `withTextAtPath` changes the one text inside it (a missing list entry is created blank in the Italian's shape, keeping `chapterKey`, `faceKey` and `href`). The edit goes through the collection's own draft save, so its limits and revision rules apply. A `revision` the owner no longer sees returns `stale` and writes nothing. A text past its own field's limit (chapter labels, Scene labels, menu and SEO texts, a stop's note and items) answers `refused` `too-long`: `saveText` checks it with the collection's own predicate before the save, which would throw.
- **Review** (`review.ts`): `markReviewed` takes the draft `revision` the owner read; a moved draft answers `stale` and marks nothing. It records both hashes for the fields given; a field blank in either language or not a field of the document is left alone. Over-limit requests (too many fields, a text over `MAX_TRANSLATION_LENGTH`) are typed `refused` outcomes, never throws.
- **Glossary** (`glossary.ts`, `seed.ts`): terms the translation keeps (`keep`) or renames (`translate` with EN, FR, DE). A term or translation matching a reserved term is refused (ADR 0009). The mockup's terms are seeded once.
- **Public site**: nothing here changes what visitors read. The site falls back field by field (`model/content/localesread.ts`), so a locale with some fields written shows those and the rest in the next asked locale, with the fallback notice. A list (stats, limits, bullets, tags, calls to action) is one field, written only when every entry has its text (`isList`): saving one entry creates the ones before it blank, so a list being translated shows the next locale's whole list until it is complete. An AI translation accepted from the assistant is written as a `to-review` mark (`model/ai/decisions.ts` through `writeMarks`), and the AI review rule keeps it from going public until the owner marks it reviewed.

## Files

| File | Owns |
|---|---|
| `status.ts` | Marks, the text hash and the derived state (pure). |
| `fields.ts` | A document's translatable fields per locale (pure). |
| `textpath.ts` | Changing one text of a locale record by field path (pure). |
| `translationedit.ts` | The one-field edit a translation save sends (pure). |
| `rows.ts` | Rows and tallies, with their validators (pure). |
| `tables.ts` | The `translationMarks` and `glossaryTerms` tables. |
| `marks.ts` | Reading and writing marks. |
| `overview.ts`, `document.ts` | The matrix and one document side by side. |
| `save.ts` | Saving a text. |
| `review.ts` | Marking fields reviewed. |
| `glossary.ts`, `seed.ts` | The glossary and its seed. |

## Invariants

- Editing one field of a locale never stores the other fields of that locale as empty; an empty field counts as not written, so the site falls back.
- Marks never carry the texts, only their hashes.
- Marks of a deleted document are ignored by the overview (not cleaned up).
