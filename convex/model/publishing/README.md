# Publishing UI and audit

Domain code behind `convex/publishing.ts`, `overview.ts`, `history.ts`, `trash.ts` and `activity.ts` (ticket 15b, ADR 0003). The functions there are thin: owner check, one call here, return. Publishing itself stays in `model/content` (`content.publish`, `content.rollback`); nothing here duplicates it.

## Files

| File | Owns |
|---|---|
| `diff.ts` | `toFieldChanges(before, after)`: what differs between two snapshots, field by field and locale by locale (pure). Pubblica diffs draft against live, Cronologia version against the one before it. |
| `title.ts` | `toDocumentTitle`: the Italian name a document is listed under. |
| `pending.ts` | What Pubblica reviews: every draft that differs from live (or was never published, unless the site already shows it: the appearance's defaults), its changes and the rules as publish would run them. |
| `releaselist.ts` | The latest 50 releases for Pubblica, with the documents they carried and whether each is live now. |
| `rollbackeffects.ts`, `rollbackpreview.ts` | What a rollback would do to each document (restored, back online, offline) before the owner confirms (pure, then read). |
| `history.ts` | Cronologia: documents with versions, a document's versions, a version's diffs, and restoring a version into the draft. |
| `restoredraft.ts`, `droplocales.ts` | Making a draft equal to a snapshot through the same draft writers as the editors, locales the snapshot lacks dropped. Shared by Cronologia and the trash. |
| `overview.ts` | Panoramica, built from the same reads as the other screens. `ai` is a typed seam for the assistant (ticket 14). |

Related: `model/activity` (the log), `model/trash` (deleted drafts).

## Rules

- A publish is per document: versions are per document, so a release carries whole documents, never single fields.
- Rollback does not run the rules (ADR 0003). Content that now breaks one stays live; `rules.listLiveViolations` lists it and Pubblica and Panoramica show it.
- Restoring a version or a trashed draft writes the draft only. Nothing goes live until the owner publishes.
- The activity log names documents and releases, never their text and never a reserved term. It is written in the transaction of the event.
- A deleted draft goes to the trash whole. A note, a step or a project can be deleted while live: it stays online, Pubblica lists it as a removal (`isRemoval`, revision -1), and the publish that carries it takes its pointer away (`content/removal.ts`, `removedDocuments` on the release). Deleting one also takes it out of any scheduled release.
