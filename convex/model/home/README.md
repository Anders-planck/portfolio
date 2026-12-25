# Home

Domain code behind `convex/home.ts`: Home composed from the content store (resolution 4, ADR 0003) into one view the site renders through the immersive engine. The functions there are thin: read, compose, return.

## Flow

- **Read**: `read.ts` `readHomeView` reads the published `page/home`, `scene/home`, `profile/main` and every published `project` and `milestone` (`model/content/pointers.ts`). Preview passes one draft (`getPreview` checks the token first); it replaces that document's published version, or joins Home if it was never published.
- **Metrics**: the metric keys referenced in all that prose are read once (`model/metrics/renderable.ts` `readRenderableMetrics`), so every figure on Home is a rendered `{{m:key}}` (ADR 0004); a key with no verified reading renders `unavailable`, never a number.
- **Compose** (pure, `compose.ts`): the visible chapters in page order, each with its copy, picked field by field from the asked locales (see Copy fallback; the site sends the page locale, then its fallbacks), its scroll share, its Block pose and what its source brings (`sections.ts`): `profile` (hero heading, subtitle and status from the Profile), `faces`, `projects` (the first five by `order`), `page` (the chapter's points), `milestones` (chronological, a year-only step first in its year: `model/content/milestoneorder.ts`, shared with Percorso), `contacts`. `missing` while the page, the scene or the Profile is not published (the hero and contacts would otherwise show made-up defaults).
- **Editor limits**: `home.getEditorLimits` hands the CMS `limits.ts` `HOME_EDITOR_LIMITS`: the ranges saving checks (`SCROLL_SHARE_LIMITS`, `CHAPTER_LABEL_MAX_LENGTH`, `SCENE_LIMITS`), the steps the validators allow (sources, sizes, perspectives, tilts) and the gallery size, so the inputs and the server use one rule.
- **Block pose**: a chapter holds the turn the chapters before it made (`toBlockPosesFromChapterMotion`), so the Block opens on its first face and each chapter's `turnDeg` plays while the reader scrolls to the next one. Hidden chapters still count, so hiding one never turns the Block to another face for the chapters after it. The scene's motion keys must name chapters of the page (`scene-motion-chapter` rule).
- **Copy fallback**: field by field (`model/content/localesread.ts`, shared with Percorso; Projects pick field by field in `projects/pick.ts`). For each text (a chapter's title and line, the hero's title lines and subtitle, the profile and contact sections, a face label, a milestone title) the first asked locale that wrote it wins; an empty string counts as not written. `shownLocale` is the least preferred locale actually used, so the fallback notice is true. The CMS saves only the field edited in a locale, never the others as empty.
- **Addresses**: a call to action or Profile link that is not a safe address (`isSafeHref`) blocks the publish (`unsafe-address` rule) and is left out of the view, so a draft preview or an old version cannot carry one to the page.

## Files

| File | Owns |
|---|---|
| `view.ts` | The view's validators: rendered text, faces, slabs, milestones, sections, chapters, Block settings. |
| `sources.ts` | The documents Home is made of, the asked locales, picking a translation, rendering prose (pure). |
| `sections.ts` | What each source brings: faces with their project's colour, slabs, timeline, hero, contacts (pure). |
| `compose.ts` | The view from the documents, and the Block poses (pure). |
| `read.ts` | Reading the documents (published, or with a draft for preview) and the metrics. |
| `limits.ts` | What the CMS editors may pick: ranges, steps, gallery size. |
| `seed.ts` | The verified seed Home (mockups), published once. |
| `home.fixture.ts` | Snapshots for the pure tests. |

## Invariants

- A face's colour is its project's `colorToken`, read at compose time: it is never stored on the face. A face whose project is not published wears `surface`.
- Every prose field of every Home document goes through the publish rules (`model/content/prose.ts`), so no free numeral reaches Home; figures come only as metric references.
- Each document falls back on its own; `shownLocale` is the page copy's, which decides the fallback notice.
