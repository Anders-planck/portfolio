# Stage (immersive engine)

The engine of every immersive page (GLOSSARY): Home, Lavori, Percorso and the
project pages give it their chapters and Block faces as data (`StageChapter`,
`BlockFaces`); the demo at `/demo` runs it on placeholder copy (in development and in the e2e build only: `VITE_ENGINE_DEMO`; deployed, it answers 404).

## Flow

- One DOM for both layouts. CSS picks the layout with the `immersive:`
  variant (`src/styles/globals.css`: ≥1024px wide and ≥640px high, fine pointer,
  no reduced motion; ADR 0008, resolution 7), so the server already renders the right
  geometry and the first load does not shift. JS adds behaviour only.
- `stage.tsx`: one grid (`immersive:grid`, pulled up under the header with
  `immersive:-mt-header`) with two layers in the same cell: the scene
  (`stage-scene.tsx`, sticky and one viewport tall) and the chapters over it
  (`pointer-events-none`; each section's text is `pointer-events-auto` while
  it is the active one). Linear: a column, the still Block above the
  chapters; navigation, hint, index and progress bar are `hidden`.
- `chapter-section.tsx`: the text sits in a sticky zero-height wrapper, at
  the mockup's place (`top-lowered-34 left-frame w-124`: the frame's margin,
  lowered on a tall window), and an `aria-hidden` spacer makes the section
  `lengthInViewports` tall
  (`entities/chapter/to-chapter-scroll-ranges.ts`, exact shares of the scroll,
  which Pagine e capitoli also reads); the last section keeps one more
  viewport so it can end. Only the active section's text shows
  (`data-active`) and plays its entrance. Linear: the text just flows.
- `use-stage-scene.ts` (`to-stage-progress.ts`): progress is how far the
  Stage's top has gone up over the most it can (its height less a
  viewport). It builds the `BlockScene` the Block follows, keeps the active
  chapter (told by the drive when the scroll enters another one), and
  publishes the progress in whole percents to
  `shared/stage-progress/stage-progress-store.ts`, which the header's
  counter and the progress bar read. `use-immersive-layout.ts`
  (`IMMERSIVE_MEDIA_QUERY`, same query as the variant) tells JS when to drive.
- `use-chapter-navigation.ts`: index and ‹ › scroll to a chapter and replace
  the address hash; ‹ › step from the chapter last asked for while the scroll
  is on its way. `chapter-navigation.tsx` announces only after ‹ ›.
- `keep-reading-position.ts` (`to-reading-position.ts`): when the layout flips
  (resize across 1024px wide or 640px high, pointer or reduced-motion change), puts the same
  point of the same chapter back under the reading line: the viewport's top
  when immersive (where a chapter takes the Block), its middle when linear.
  Never uses the hash.

Before any script the server's page already holds the first frame
(`opening-frame-style.tsx`): the opening's, or that of the chapter the page
lands on, at the reader's place in it. The server cannot know which, so an
inline script (`arrival-script.tsx`) goes there while the page is parsed (the
anchor, or the position saved for a reload), marks the chapter `data-here` and
writes the Stage's progress (`--stage-progress`); without scripts the anchor
alone decides, at the chapter's start. The frame's CSS holds every part the
drive moves (stage, Block, the five face slots, the two caps), each number as
`calc()` on the share through the chapter (`to-css-following-share.ts`). Where
the Stage is immersive the head of its pages (`stage-arrival-link.ts`) holds
the first paint until that script has been parsed. What React lays out for a
chapter (the column, the stage's shift) is said by the chapter's
`data-arrival` (`stage-arrival.ts`) and held by the `shift-*` and `arriving-*`
variants; so are the gallery's slabs (pictures, the links are the driven
Block's) and the opened layers, at the chapter's start. The drive writes its
first frame without easing and marks the Block `data-driven`.

The Block itself lives in `src/features/block/`: `toSceneFrame` (pure) turns
the progress, the chapters' poses (yaw, turn and its easing, scale, stage
offset, arrangement: `block`, `disassemble`, `gallery`) and the pointer into
one frame; `driveBlock` writes it to the stage, the Block, the five face
slots and the two caps through refs, once per frame and never while off
screen, and reports the chapter, the progress and the front face only when
they change; drag in
`track-block-drag.ts`, which captures the pointer only once a press becomes
a drag, so a plain click reaches the face under it). In the immersive layout
its faces are buttons that turn to the front (resolution 4), the front one
`aria-current`; on a face, ← → Home End turn it, Up/Down are left to page
scroll. `blockSettings` (the scene's size, perspective, tilt, drag and
pointer follow, `block-settings.ts`) default to the mockup's; Home passes its
published scene's.

## Invariants

- Window scroll only: no ancestor of the Stage may scroll (`LayoutContent`
  does, so pages put the Stage in a plain `Stack`), or the scene unpins.
- Every chapter is always in the DOM with its `id`, a real heading (`h1` for
  the opening) and its eyebrow (the opening has its `preface` instead); the index, the navigation and the
  eyebrow share `toChapterNumber` (00 = opening; N = the last chapter's number).
- The Block pose and the active chapter come from the same progress; the
  immersive reading line sits where that progress is read, at the top.
- `pt-header` / `scroll-mt-header` come from the `--spacing-header` token,
  which reads AppShell's measured header height.
- React renders once per chapter crossed or face turned to the front, never
  per frame (`e2e/immersive-performance.spec.ts` counts commits).
