# Projects

Domain code behind `convex/projects.ts`: the Projects collection (ticket 09). A project is `projects` (fields, shared by every locale: kind, stage, visibility, colour token, links, period, order, hidden) plus `projectContent` (copy, one record per locale), saved and published through the content store like every other collection (`model/content/project.ts`, `projectdraft.ts`).

## Flow

- **Public read** (`read.ts`): `readProjectCards` (Home gallery and Lavori) and `readProjectPage` (ProgettoView) read the published projects, render their prose with the metrics they reference once (ADR 0004), and hand them to the pure composers (`compose.ts`). Hidden projects are left out of cards, the page, "n / N" and previous/next.
- **Compose** (pure, `compose.ts`): `toProjectCards` (order, colour from `colorToken`, line and proof) and `toProjectPage` (each field of the copy from the first asked locale that wrote it, `pick.ts`, so a partial translation shows its fields and falls back for the rest; `fallbackLocale` names the other locale some shown field came from; neighbours by order; an address that is not safe is never shown). A reserved project (`visibility: reserved`) shows its method only: the product part of the AI section and the links are null, and the page shows its own notice.
- **CMS** (`cms.ts`, `manage.ts`): the Progetti list rows (publication state, checks counts), the editor's checks, create (empty project last in the order, idempotent on its key), keyboard move up/down (`moveProjectDraft`: the server swaps the project with its neighbour in the order as it is now, so two quick moves never undo each other; only the projects that change place are saved) and delete (refused for a project that was ever published, hidden or not, since its live version would lose its draft: hide it; and for a project a note still links, draft or live).
- **Seed** (`seed.ts`): the nine projects of the mockups; each project missing from the live site is added, the ones already live are never touched. See the header of the file for what is left out on purpose.

## Files

| File | Owns |
|---|---|
| `view.ts` | The validators of the public view: card, page, neighbours. |
| `compose.ts` | Cards and page from the published snapshots (pure). |
| `pick.ts` | The copy field by field in the asked locales (pure). |
| `read.ts` | Reading the published projects and the metrics they reference. |
| `cms.ts` | The Progetti list rows and the editor's findings. |
| `manage.ts` | Create, move up or down, delete drafts. |
| `stablejson.ts` | Comparing a draft with its live version, key order aside (pure). |
| `seed.ts` | The verified seed of the nine projects. |
| `projects.fixture.ts` | Snapshots for the pure tests. |

## Invariants

- Colour lives only in `projects.colorToken`; nothing else stores or derives one.
- A reserved project never shows product or domain words: its copy is method only, and the reserved-terms rule (ADR 0009) blocks a publish that names a term.
- A figure is only ever a `{{m:key}}` reference to a metric that exists (ADR 0004); the numeral and reference rules block anything else.
- Every locale falls back to the next asked locale field by field: a field is taken from the first locale where it is non-empty, so saving one field in `en` never hides the Italian rest.
- Stored projects may lack the fields ticket 09 added (`storedProjectFieldsValidator`, optional in `schema.ts` and in the version snapshots): `toProjectFields`, `toProjectContentRecord` and `toSnapshotFromStored` fill the defaults on every read, so nothing outside the store sees the old shape.
- A project's AI section must tell what AI does in the product and how AI was used to build it, or say why not (rule `project-ai-section`, `content/aisectionrule.ts`).
- A note's linked projects must be live and shown (`notes/noterule.ts`, `RuleContext.shownProjectKeys`; the projects of the same publish count).
