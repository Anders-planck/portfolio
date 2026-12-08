# 0010 · Appearance params become Astryx CSS on the server

Status: accepted · 2026-11-24

The published appearance (theme params: type scale `basePx` and `ratio`, `fonts` body/heading/code, `radiusMultiplier`, `mode`; motion params: `tempo`, `character`) lives in Convex. Convex validates it on publish (ranges, font names) and serves it from a live query. A TanStack Start server function applies it to the built portfolio theme with Astryx's own generators (`defineTheme({ extends })` + `generateThemeCSS`) and returns the CSS. The root loader fills both queries, so the server renders the CSS in a `<style>` after the built theme stylesheet (same `astryx-theme` layer and `@scope`, so it wins by order) and sets `data-theme` and `data-astryx-theme` on `<html>`. `<Theme>` keeps the built theme. The first paint has the params, hydration renders the same string, and a publish restyles open pages without a reload or a rebuild: when the live params move past the params the CSS was made from, the browser fetches the CSS again and keeps the old one until it arrives (and for good if the fetch fails).

How each param maps: `basePx`/`ratio` → Astryx type scale (the theme's heading weights are carried over); `fonts` → family names with fixed fallbacks; `radiusMultiplier` → multiplies the theme's own radius tokens (`none` and `full` stay); `tempo` → multiplies the theme's own duration tokens and sets Astryx tempo, which springs read (the neutral base sets a duration scale, so the Astryx knob alone would not move durations); `character` → the Astryx knob; `mode` → `<Theme mode>` and `<html data-theme>`. Font names go into raw CSS, so Convex accepts only letters, digits, hyphens and single spaces, and no CSS-wide keyword. It checks the rules again when it serves the params (a row written past `publish` falls back to the defaults), and the generated CSS has every `</` escaped, so it cannot close its `<style>`.

The server function takes no input: it reads the published params from Convex itself, so nobody can make it generate arbitrary CSS, and the CSS is only ever made from validated params. It keeps the last few results per Worker isolate, so the generators run about once per publish per isolate. Failures never fail a page: if the CSS cannot be made during server rendering, the page renders with the built theme and no inline CSS; a publish between the loader's two reads only means the CSS is fetched again.

Rejected: a runtime theme passed to `<Theme>` (Astryx injects it on the client, so it flashes); generating in the browser (the generators add ~6 KB gzip and ~20 ms at hydration); generating in a Convex query (Convex code may not import the theme, ARC-01); hand-written CSS variables (duplicates Astryx's type-scale, dynamic-type and adaptation rules); rebuilding the theme on publish (needs a deploy).

Limits, for later tickets:
- The CSS is the whole theme (~28 KB, ~4.5 KB gzip), inline in every page and again in the dehydrated query state. Serving it as a cacheable stylesheet keyed by a hash is the next step if the budget needs it (ticket 17).
- Server rendering reads the params twice from Convex (the live query and the server function). One round trip more per page render.
- Only fonts the page already loads (Figtree, from the theme) or the reader has installed render; loading new font files is not covered.
- The theme's touch adaptation (coarse pointer under 1024px) keeps its own type scale; `basePx`/`ratio` apply everywhere else.
- Project colour tokens are not covered yet.
- The `appearance` table is a stand-in: the content store (ADR 0003, ticket 03) replaces it with `theme` and `motion` documents with drafts and releases, and owner auth guards the write.
- The defaults (base 16, ratio 1.25, design resolution 11) differ from the built theme (14, 1.2), so the generated CSS always applies.

## Amendment · ticket 16 (2026-12)

- **Store.** The `appearance` stand-in is gone: the theme and motion params are one content-store document (`appearance/site`, ADR 0003) with a draft, versions and releases, edited in the CMS (Tema e tipografia, Animazioni e cursore) and published like any content. The server function and the root loader read the published document, so everything above is unchanged.
- **Params added.** Motion gains `entryDistancePx`, `staggerDelayMs`, `lineDelayMs`, `cursor` (on/off, ring inertia, ring, link and label diameters), `magnetic` (radius, strength) and `cardTilt` (pitch, yaw). The site reads them (cursor, magnetic controls, card tilt, entry distance and stagger); `lineDelayMs` is stored and published but no page animates a title line by line yet. Every number has a range (`APPEARANCE_LIMITS`) that Convex enforces at publish and serves to the CMS (`appearance.getEditorLimits`), so the sliders and the server use one rule. A published row with a number out of range or a bad font name serves the defaults.
- **Project colours** are not appearance: the owner edits them in Tema, but each colour is saved in its project's draft and goes live with that project.
- **Site settings** (`siteSettings/site`) are a second content-store document: menu and CV button, enabled languages, per-page per-locale SEO (Home, Lavori, project template, Percorso, Note, note template, 404), redirects and per-locale slugs for projects and notes. The site reads the published one through `siteSettings.getPublished`; sitemap and robots come from it too and stay closed off the production host (`SITE_ORIGIN`).
- **The defaults** (base 16, ratio 1.25) still differ from the built theme (14, 1.2).

## Amendment · ticket 16, fidelity (2026-12)

- **`lineDelayMs` is wired**: the title line reveal reads it (`use-line-reveal.ts`), so the earlier "stored and not animated" note no longer holds.
- **Stored versus served.** New motion fields (`entries` switches, `cursorLabels`) are optional in the stored validator and filled by `toAppearance`, so an older row serves the defaults; a test keeps an old-shape row reading cleanly. `keepsPageOnLanguageSwitch` follows the same rule in the site settings.
- **Entries and labels.** Four switches (title lines, staggered lists, reading bar, table of contents following the scroll) and three cursor labels (empty means the site's translated word) are published with the appearance; the site honours them.
- **The CMS theme.** The CMS has its own Astryx theme (`themes/cms`, a nested `<Theme>` under the CMS routes), with the mockup's type leading, radii, card padding and borders. It does not touch the public site.
- **The fidelity gate** (`e2e/fidelity.spec.ts`, project `fidelity`, run with `FIDELITY=1`): per card the ink diff must be at or under the noise floor (two renderings of the mockup), every text and labelled control of the mockup must be on the screen with the same type values (controls within 2px), and a difference must be listed in `e2e/fidelity-allowed.ts` with the ticket or resolution that makes it so. The project is off in CI while the screens differ from the mockups.
- **Retired slugs.** The addresses a project or note had in past versions redirect to the current one (`siteSettings.getPublished` returns `retiredSlugs`; the serve step drops a retired slug that now belongs to a live page).
- **Exception to UI-01.** The scale preview (`scale-preview.tsx`) sets `fontSize` inline: each row shows the owner's unpublished base and ratio, a value no token or utility can hold. Nothing else uses an inline style.
