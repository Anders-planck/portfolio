# Percorso

Domain code behind `convex/percorso.ts`: the career path composed from the content store (ADR 0003) into one view the site renders through the immersive engine. The functions there are thin: read, compose, return.

## Flow

- **Read**: `read.ts` `readPercorsoView` reads the published `profile/main` and every published `milestone` (`model/content/pointers.ts`), then the metrics their prose references (`model/metrics/renderable.ts`), so every figure is a rendered `{{m:key}}` (ADR 0004); a key with no verified reading renders `unavailable`, never a number.
- **Compose** (pure, `compose.ts`): the fallback is field by field, like ticket 08's chapter copy: for each field (the Profile's `percorsoTitle`, `percorsoLead`, `stats`, and each step's `title`, `faceLabel`, `note`, `bullets`, `tags`) the first asked locale that wrote it wins, an empty string or empty list counting as not written. `shownLocale` is the least preferred locale actually used, so the fallback notice is true. `missing` when the Profile's title is written in no asked locale or no step has a title; else the header, the steps in chronological order (`model/content/milestoneorder.ts`: oldest first, a year-only step counts from January, ties by key), the skills and the languages. Each step carries its own `faceNumber`, so the Block's face for a step is data, not position; a step with no title in any asked locale is left out.
- **CMS reads** (owner only): `percorso.listMilestones` gives the step drafts in face order (`list.ts`), and `percorso.getEditorLimits` the limits (`limits.ts`) the inputs share with saving.
- **Save and publish**: steps and the header save through `content.saveDraft` and publish through `content.publish`, like every collection. A step save the CMS could not have sent (a key that is no anchor, dates out of range or order, more bullets than the page holds, an eleventh step) throws and saves nothing (`model/content/milestonedraft.ts`); the Profile refuses more than `MAX_PROFILE_STATS` stats.

## Order and faces

Percorso shows the steps in face order (the mockup's: Madisoft, A-Cube, Unife, the owner's own projects), and so does the CMS list, because reordering there is moving a step to another face of the Block (resolution 18: buttons, so it works from the keyboard). A move is `percorso.swapFaces`: ONE mutation that swaps the actual `faceNumber` values of the two drafts (not list positions, so faces the owner picked by hand stay true), with a revision guard on both (`stale` changes nothing; a same key or a missing draft is `missing`). It answers the new revisions, so the CMS publishes the pair together in one `content.publish` selection. The list buttons say they swap the face, not the chronological order, and stay disabled while the open step has a pending or failed save. The Block has four faces: a fifth step starts over on the first, and a new step takes the first free face.

Two live steps sharing a face is not blocked (a single step can be published alone) but warns: the publish rule `milestone-face` (`model/content/milestonerule.ts`) reads the faces of the other live steps (`RuleContext.milestoneFaces`), overridden by the steps in the same selection. A step with no `title` or `faceLabel` in the default locale is blocked (`milestone-name`).

## Stored and resolved shapes

`faceNumber` (steps) and `percorsoTitle`, `percorsoLead`, `stats` (Profile) were added after rows and version snapshots existed, so the stored validators keep them optional (`storedMilestoneFieldsValidator`, `storedProfileContentFieldsValidator`) and every read goes through `toMilestoneFields` / `pickProfileContentFields`, which default them (face 1, empty header, no stats). No backfill is needed; `percorso.oldshape.test.ts` loads an old-shape row and snapshot.

## Files

| File | Owns |
|---|---|
| `view.ts` | The view's validators: rendered text, stats, steps, skills. |
| `compose.ts` | The view from the documents (pure). |
| `read.ts` | Reading the published documents and the metrics. |
| `list.ts` | The CMS list of step drafts, in face order, with each draft's revision. |
| `swap.ts` | The atomic face swap of two drafts (`percorso.swapFaces`). |
| `delete.ts` | Moving a step to the trash (`percorso.deleteMilestone`); a live step leaves Percorso with the next publish that carries the removal. |
| `limits.ts` | What the CMS editors may write: year range, list sizes, step and stat caps. |
| `seed.ts` | The verified seed steps (mockups, Italian only), published once. |

## Invariants

- Every prose field of a step and of the Profile's header goes through the publish rules (`model/content/prose.ts`): no free numeral, no malformed or unknown metric reference. The seed has none: its figures are references.
- The Madisoft step carries the method only, never a product or domain word.
- A draft is never public: the page reads only published versions.
