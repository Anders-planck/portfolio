# Theme editor (Tema)

Tema's controls and preview: fonts, text scale, radius, mode. Saved as the
`appearance` draft's `theme`.

## Text scale and the phone

- `type-scale.ts`: the sizes of the scale (base × ratio^step), rounded to
  0.001rem as the site's tokens. 5xl is step 6.
- `phone-title-fit.ts` (pure): the rule. The widest word of every title the
  site draws at 5xl on a 390 px phone must fit its 358 px column. The ratio's
  limit is the largest, in hundredths, at which it fits; `toRatioMax` keeps it
  inside the slider's own range. It takes the measure as an argument.
- `load-display-word-measure.ts`: the measure in the browser. Canvas
  `measureText` after `document.fonts.load`, in the headings font chosen in
  Tema, with the weight and letter-spacing of the site's display-1 read from
  `portfolioTheme`.
- `use-display-word-measure.ts`: that measure as a reading (reading, ready,
  failed). It measures again whenever the headings font changes.
- `use-widest-phone-title.ts`: the widest word of the /lavori title (4
  languages) and the Home's two title lines (the Profile, every locale). The
  ratio slider (`style-panels.tsx`) stops there.
- The Profile (`pages/cms-profile/use-title-fit.ts`) uses the same rule and
  measure: a title line too wide at Tema's scale is a block.

## Invariant

La larghezza dei titoli si controlla solo nel CMS, perché serve il font; il
server non la ricontrolla. Title width is checked only in the CMS, because it
needs the font; the server does not check it again. A character limit would
be wrong both ways, and the CMS is the only client that writes these titles.
