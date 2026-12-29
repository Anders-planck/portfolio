# 0008 · Immersive on wide fine-pointer screens, linear elsewhere

Status: accepted · 2026-11-24

Immersive pages use window scroll with real sections and a sticky scene, never an inner scroll container. At ≥1024px with a fine pointer and without reduced motion they pin the scene and animate it; otherwise the same DOM renders as a linear page (Home stacked sections with a static Block image; Lavori list; project as an article with the slab as header image; Percorso vertical timeline). Custom cursor, tilt, magnetic and parallax are disabled on touch and with `prefers-reduced-motion`.

Amended 2026-12-29: the window must also be at least 640px high; under it the scene and the chapter copy no longer fit, and texts were cut by its foot (1366×600), so the page is linear.
