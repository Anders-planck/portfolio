# CMS boards

The approved CMS design (2026-12-22): 38 desktop boards at 1440px and 54 phone boards at 390px, whose names start with `T`. `canvas.json` lists titles and sizes.

These boards replace `../cms-*.dc.html`. The old files stay only while a fidelity test still reads them: the ticket that rebuilds a screen deletes its old board.

- The `<style>` block in each board's helmet is the same everywhere: shared tokens and components.
- `Stati` and `TStati` collect the states every screen shares: saving, publish results, preview, AI assistant, upload, errors, empty.
- Dates, versions, translation states, "Progetto senza titolo" and the trash's contents are examples, not data to seed.
- A real field, action or state missing from a board stays, in the same style. A control the backend does not support is not built. Both are reported.
