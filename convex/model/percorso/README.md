# Percorso

Domain code behind `convex/percorso.ts`: the career path composed from the content store (ADR 0003) into one view the site renders through the immersive engine. The functions there are thin: read, compose, return.

## Flow

- **Read**: `read.ts` `readPercorsoView` reads the published `profile/main` and every published `milestone` (`model/content/pointers.ts`), then the metrics their prose references (`model/metrics/renderable.ts`), so every figure is a rendered `{{m:key}}` (ADR 0004); a key with no verified reading renders `unavailable`, never a number.
- **Compose** (pure, `compose.ts`): `missing` until the Profile has copy for the asked locales and one step is published; else the Profile's header (`percorsoTitle`, `percorsoLead`, `stats`), the steps in chronological order (`model/content/milestoneorder.ts`: oldest first, a year-only step counts from January, ties by key), the skills and the languages. Each step carries its own `faceNumber`, so the Block's face for a step is data, not position; a step with no copy in any asked locale is left out.
- **CMS reads** (owner only): `percorso.listMilestones` gives the step drafts in face order (`list.ts`), and `percorso.getEditorLimits` the limits (`limits.ts`) the inputs share with saving.
- **Save and publish**: steps and the header save through `content.saveDraft` and publish through `content.publish`, like every collection. A step save the CMS could not have sent (a key that is no anchor, dates out of range or order, more bullets than the page holds, an eleventh step) throws and saves nothing (`model/content/milestonedraft.ts`); the Profile refuses more than `MAX_PROFILE_STATS` stats.

## Order and faces

The site is chronological; the CMS list is in face order, because reordering there is moving a step to another face of the Block (resolution 18: buttons, so it works from the keyboard). A move swaps the faces of the two steps involved (`src/entities/milestone/to-face-reassignments.ts`). The Block has four faces: a fifth step starts over on the first.

## Files

| File | Owns |
|---|---|
| `view.ts` | The view's validators: rendered text, stats, steps, skills. |
| `compose.ts` | The view from the documents (pure). |
| `read.ts` | Reading the published documents and the metrics. |
| `list.ts` | The CMS list of step drafts, in face order. |
| `limits.ts` | What the CMS editors may write: year range, list sizes, step and stat caps. |
| `seed.ts` | The verified seed steps (mockups, Italian only), published once. |

## Invariants

- Every prose field of a step and of the Profile's header goes through the publish rules (`model/content/prose.ts`): no free numeral, no malformed or unknown metric reference. The seed has none: its figures are references.
- The Madisoft step carries the method only, never a product or domain word.
- A draft is never public: the page reads only published versions.
