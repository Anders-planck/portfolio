# Content store

Domain code behind `convex/content.ts` (ADR 0003). The functions there are thin: owner check, one call here, return.

## Flow

- **Draft**: `saveDraft({ edit })` → `drafts.ts` `saveDraftEdit`, which hands the edit to its collection's draft module (`edit.collection`), creating the document from empty values on its first edit:
  - `profiledraft.ts`: `profile` from `fields`, `profileContent` per locale from `localeEdit` (fields patched one by one);
  - `pagedraft.ts`: `pages`, one `chapters` row per chapter (the whole list in order: a reorder moves every chapter at once; a chapter left out is deleted with its copy) and `chapterContent` per chapter and locale (the whole copy of the locale);
  - `scenedraft.ts`, `projectdraft.ts`, `milestonedraft.ts`: one row per document, its small per-locale content kept in the row (`localeedit.ts`).
  A save the CMS could not have sent (an invalid chapter list, copy for a missing chapter, scene settings out of range) throws and saves nothing.
- **Editor read**: `getEditableDraft` → `editable.ts` `readEditableDraft`: one document in one locale, empty values before its first save, with the revision publish checks.
- **Publish**: `publish` → `releases.ts` `publishSelection`: each selected document carries the draft `revision` the owner reviewed (`saveDraft` returns it; every save moves it), and a draft saved since then returns `stale` and writes nothing. Then it reads the selected drafts as snapshots, runs `rules.ts` `PUBLISH_RULES` (a `block` finding returns `blocked` and writes nothing), writes immutable versions (`versions.ts`; a document that shows the same as its live version carries that version again, so an unchanged publish adds none: `releaseversions.ts`), records a release and moves the published pointers (`pointers.ts`). A selected document with no draft that is still live is a removal (`removal.ts`: a deleted note): the release lists it in `removedDocuments` and its pointer goes (`unpublishDocuments`).
  `limits.ts` refuses a request that is empty, names a document twice, holds more than 100 documents or has a note over 500 characters.
- **Schedule**: the same call with a future `scheduledAt` (past: refused, `{ status: 'past' }` and nothing written; it never publishes at once) freezes the versions now, records a `scheduled` release with each document's current pointer (`expectedPointers`) and schedules `content.publishScheduled`. When it runs: if a pointer moved since (a later publish or rollback), or a file it swaps is no longer the `from` it recorded (swapped or deleted for good since), the release becomes `failed` with `{ kind: 'conflict', documents, mediaIds? }` and swaps nothing; else if a media it swaps is in the Cestino, `failed` with `{ kind: 'trash', mediaIds }` (a conflict wins when newer content also went live); else if a rule blocks, `failed` with `{ kind: 'rules' }`; else `published`. All documents and files or none. A failed release frees its `releaseFiles`: a file only it named leaves R2.
- **Rollback**: `rollback.ts` `rollBackToRelease` restores the site as it was right after the target release: every document points at the version it had then, documents first published later are unpublished (`pointers.ts` `replaceLiveSite`). It is a new `published` release with `rolledBackFrom`. No rules, drafts untouched.
- **Read**: the public site reads the `getPublished` query → `pointers.ts` `readPublishedDocument`. Preview calls the `getDraft` action with a token from `preview.ts` (HMAC-SHA256, one hour, secret of at least 32 bytes from `model/env.ts`): `ready` with the draft, `expired` or `no-draft`; a token this backend did not sign throws. It is an action so expiry is checked against the clock on every call; a cached query result could outlive the link.

## Files

| File | Owns |
|---|---|
| `locales.ts` | Site locales and their guard. |
| `profile.ts` | Profile fields, per-locale content fields (listed once, in the validator and `pickProfileContentFields`; they include Percorso's heading, lead and stats) and their empty values. |
| `page.ts` | Page collection: chapters (anchor, scroll share, visibility, source) and their copy per locale; the chapter list rule. |
| `scene.ts` | Scene collection: the Block's faces, size, perspective, tilt, motion per chapter, drag and pointer follow; their limits. |
| `project.ts` | The parts of projects Home needs (ticket 09 grows it). |
| `milestone.ts`, `milestoneorder.ts`, `milestonerule.ts` | Milestones (ticket 10): period, face number, per-locale role, note, bullets and tags with their limits and key rule, and their chronological order (`model/percorso/`); the stored validators keep `faceNumber` optional (defaults on read), and `milestonerule.ts` holds the publish rules `milestone-name` (block) and `milestone-face` (warn). |
| `profiledraft.ts`, `pagedraft.ts`, `scenedraft.ts`, `projectdraft.ts`, `milestonedraft.ts` | Each collection's draft tables: save, read as a snapshot. |
| `localeedit.ts` | A locale edit to content kept in the draft row (pure). |
| `localesread.ts` | The field-by-field locale fallback every composer shares (`LocalesRead`): the first asked locale that wrote a field wins, and `shown` is the least preferred locale used. |
| `editable.ts` | What a CMS editor opens, for every collection. |
| `snapshot.ts` | Collections, the snapshot of a whole document, its per-locale view. |
| `drafts.ts` | The entry point to every collection's drafts: save, revision, snapshot, preview. |
| `rules.ts` | The rules engine: `PUBLISH_RULES`, the finding shape (`{rule, severity, field, locale, message}`) and `runPublishRules`, which applies the owner's choices in Regole (`model/rules/`). |
| `rulecontext.ts` | What rules know beyond the document: the metric keys that exist, every slug a note holds (draft, live, scheduled), the note count, the media the documents point at, the chapter keys of the page a scene goes with (`pageChapterKeys`), the reserved-term matcher, the Regole choices and unreviewed AI fields (read once per publish). |
| `prose.ts` | The prose fields of a document, where figures must be metric references. |
| `textfields.ts` | Every text of a document as stored (slugs, addresses, Markdown too), for the reserved-term rule. |
| `numeralrule.ts` | The free-numeral rule (ADR 0004); the finder is `model/metrics/numerals.ts`. |
| `referencerule.ts` | Metric references must be well formed and name an existing metric. |
| `placeholderrule.ts` | No `[…]` placeholder in prose. |
| `reservedrule.ts` | No reserved term in any text, nor in the file name or alt of a media shown (ADR 0009, `model/reserved/`). |
| `aisectionrule.ts` | Every project locale fills its AI section (applies once projects exist, ticket 09). |
| `profiletextrule.ts` | The texts of the Profile that Home, the footer and Percorso always show are written in Italian (`profile-text`, structural: always blocks); empty translations fall back. |
| `projectperiodrule.ts` | A project's end is not before its start (`project-period`, on `endedOn.year`); the dates are saved as written, so it blocks the publish; structural, not in Regole. Its `isPeriodBackwards` (a date without its month is its whole year) is the one period comparison: a step's save (`areMilestoneFieldsInLimits`) uses it too |
| `projecttitlerule.ts` | A project has its title in Italian (`project-title`) and, once it has Italian copy, its problem's title too (`project-problem-title`); Italian only, the other languages follow the translation rules; structural: always blocks, so a project just created cannot go online empty, nor its first chapter without a heading. |
| `hrefrule.ts` | Call-to-action and Profile link addresses must be safe (`isSafeHref`): https, mailto, an anchor or a site path. |
| `scenerule.ts` | A scene has its four faces, and its chapter motion names chapters of the page it goes with. |
| `mediarule.ts` | Media a document points at exist, are the kind the field shows (the CV a PDF) and, for images, have alt in the locales that show them (`model/media/`). |
| `translationrule.ts` | Every locale has the document and the prose written in Italian (warns). |
| `imageweightrule.ts` | Images shown weigh at most 300 KB (warns). |
| `aireviewrule.ts` | No AI-written text nobody reviewed: alt marked `to-review`, and the fields `model/ai/unreviewed.ts` lists. |
| `draftfindings.ts` | The rules on one saved draft, for the editors' live checks. |
| `liveviolations.ts` | Live content that fails a rule now, for Panoramica. |
| `versions.ts`, `initialsnapshot.ts` | Writing and reading immutable versions, ordered by `createdAt`. A document's first publish also writes its initial version (`isInitial`): the document as its editor opens before the first save, the defaults for the appearance and the site settings, one millisecond older; none when it shows the same as the first version. `addMissingInitialVersions` gives it to documents published before (`history:addInitialVersions`). |
| `releaseversions.ts` | The version a release carries for each document: a new one, or the live one when nothing differs (S-M6). |
| `pointers.ts` | Published pointers, the public read, the live set of the whole site. |
| `limits.ts` | Limits of one publish request (pure): size, duplicates, note length. |
| `requests.ts` | Idempotency: `requestId` with its kind (publish or rollback). |
| `releases.ts` | Release shapes, publish, scheduled publish and its conflict check. |
| `removal.ts` | Which collections can be removed while live, and splitting a selection into drafts and removals. |
| `scheduledreleases.ts` | The releases waiting to go live, of any document. |
| `unschedule.ts` | Taking a document out of the releases waiting to go live. |
| `rollback.ts` | Restoring the site of an earlier release. |
| `preview.ts` | Signing and verifying preview tokens (pure). |
| `seed.ts` | The verified seed profile and publishing it once. |

## Invariants

- Versions are never changed or deleted; a release only refers to them.
- The public site reads only through published pointers, so a draft is never public.
- Publish and rollback take a `requestId`, stored with its kind; repeating it returns the first release (double click, retry), and reusing it for the other kind throws.
- Every `published` release stores `liveVersionIds`, the whole live site right after it; rollback restores exactly that set.
- A scheduled release never overwrites newer live content and is never applied in part.
- A release's status decides its fields: `scheduled` has `scheduledAt` and `expectedPointers`, `published` has `publishedAt` and `liveVersionIds`, `failed` has `scheduledAt`, `failedAt` and `failure`.

## Adding a collection

Add its shapes (`<collection>.ts`: fields, content, empty values, `pick…ContentFields`), its literal to `collectionValidator` and a member to `snapshotValidator` and `localizedDocumentValidator` (`snapshot.ts`, and a case to `toLocalizedDocumentFromSnapshot`), its draft tables to the schema, and its prose fields to `prose.ts` (the type checker stops at each switch until the case is there). Then either:

- it saves through `content.saveDraft({ edit })` and opens through `getEditableDraft` (profile, page, scene, project, milestone): a draft module with its edit validator, save and snapshot read, a member of `draftEditValidator`, a case to each switch in `drafts.ts`, and its literal and empty values in `editable.ts`;
- or it has its own editor and saves through its own mutation with the same contract as `saveDraft` (`{savedAt, revision}`), as `note` does (`convex/notes.ts`, `model/notes/`): a case to `findDraftHead` and `readDraftSnapshot` in `drafts.ts`.

## Rules and Regole

Every rule runs on the server: at publish, when a scheduled release comes due, in the editors' live checks (`content.getDraftFindings`, `notes.getEditableNote`) and in `rules.listLiveViolations`. The CMS never runs rules itself (`src/` cannot import `convex/model/`, ARC-01), so the editors show exactly what publish will say. `model/rules/catalog.ts` lists the checks Regole shows: always-on ones (numbers from metrics, reserved terms, alt text) are never changed; configurable ones (placeholders, project AI section, translations, image weight, unreviewed AI) have a row in `rules` once the owner changes them, and `runPublishRules` drops their findings when off or gives them the chosen severity. Structural rules (note slugs and directives, missing media) always block and are not in Regole.

## Pending rules

(A note's linked projects are checked against the projects that are live and shown, `RuleContext.shownProjectKeys`; the project AI section rule reads each project's `aiProduct` and `aiDev` per locale, `aisectionrule.ts`.)

- **Per-locale slugs** (resolution 19): done in ticket 16, see "Slugs per locale" below.
- **Unreviewed AI suggestions**: `readRuleContext` fills `unreviewedAiFields` from `model/ai/unreviewed.ts` (a `ready` proposal on a field, and an accepted translation until the owner marks it reviewed); `aireviewrule.ts` blocks on them.

## Appearance and site settings (ticket 16)

`appearancecollection.ts` and `sitesettings.ts` are two single-document collections (`appearance/site`, `siteSettings/site`) with their own draft modules (`appearancedraft.ts`, `sitesettingsdraft.ts`) and publish rules (`appearancerule.ts`, `redirectrule.ts`, `seorule.ts`). Pure validators, defaults and limits live in `model/appearance.ts` and `model/sitesettings/`; `model/sitesettings/serve.ts` shapes what the public site reads (`siteSettings.getPublished`: menu, CV button, enabled locales, SEO, and the slugs read from the projects and notes).

**Stored versus served.** A field added after documents were saved is optional in the *stored* validator (`storedSiteSettingsFieldsValidator`, `storedSnapshotValidator` in `storedsnapshot.ts`) and filled on read (`toSiteSettingsFields`, `toSnapshotFromStored`), so a push never fails validation on old drafts or versions. New writes always use the full validator. `seoSlug` of a project's and a note's copy is such a field (`storedNoteContentFieldsValidator`, `storedProjectContentFieldsValidator`, filled with `''`).

### Slugs per locale

A project's or a note's address in a language (resolution 19, `/en/lavori/<slug>`) lives in one place only: `seoSlug` of that document's copy in that language (the draft row and every version), `''` meaning "keep the key" (a project's key, a note's own `slug`). The site settings hold no slug: the route segments (`lavori`, `note`, `percorso`) are the same in every language, so there is nothing else per language to store. `siteSettings.localizedSlugs` of the first design is only still *accepted* on old rows (stored validator) and dropped on read.

- `localizedslug.ts`: the served shape (kind, key, locale, slug), the slug pattern and `toUsableLocalizedSlugs`.
- `snapshotslugs.ts`: the entries a project or note snapshot holds (the one reader of `seoSlug`).
- `slugrule.ts`: runs on a project or note; blocks a malformed slug (`slug-address`), the same slug on another document of the kind in that language (`slug-duplicate`) and another document's address (`slug-taken`). `RuleContext.slugClaims` is every slug as live after the publish (the publish's documents over the live ones).
- `model/sitesettings/readslugs.ts` + `serve.ts`: what the public site, the sitemap and the language menu read, from the published project and note versions (a hidden project has none).
- `model/sitesettings/moveslugs.ts`: `bunx convex run siteSettings:moveSlugsIntoDocuments` moves the entries an old deployment still holds in the settings into the matching copy of the draft and of the live version (a language that already has a slug keeps it; an entry for a language the document has no copy in is dropped), then removes them from the settings. Idempotent.

Retired slugs: `movePublishedPointers` and `replaceLiveSite` record in `retiredAddresses` what each replaced or unpublished version stopped answering at (`retiredaddresses.ts`), so only addresses that were live are kept, the Italian address of a renamed note included. `model/sitesettings/readslugs.ts` reads those rows and `serve.ts` (`toRetiredSlugs`) keeps the ones no live page uses now; the public site answers 301 to the current address. `siteSettings.backfillRetiredAddresses` (`model/sitesettings/backfillretired.ts`) records the releases published before.
