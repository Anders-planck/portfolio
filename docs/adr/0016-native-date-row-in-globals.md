# 0016 · The native date field's row: one line high, set in globals.css

Status: accepted · 2026-12-29 (round 5b)

- **What.** On a touch screen Astryx's `DateInput` renders the native `<input type="date">` and shows the day over it, in an inner row 20px high. The boards (TFontiConteggio, TFontiScarta) draw the day as a 14px line at 1.4, 19.6px. The 0.2px between them moves the text by a pixel wherever the row starts on a fraction of a pixel, as it does under the «Scartare il conteggio?» question: TFontiScarta measured 0.114% against the 0.008% limit. `globals.css` gives that inner row `block-size: 1.4em`, the boards' line.
- **Why not the theme.** The theme sets the field (`.astryx-date-input`: border, padding, height), not the unnamed row inside it, and the theme editor has no target for it. The rule matches only a row that holds a native date input, so the typed field on a computer is untouched.
- **When to drop it.** When Astryx gives the overlay row the field's line height, or names the part so the theme can set it. The fidelity tests for TFontiConteggio and TFontiScarta show whether the rule is still needed.
