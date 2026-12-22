import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Page } from '@playwright/test'

import { renderMockupFrame } from './mockup-template'

const MOCKUP_DIRECTORY = join(process.cwd(), 'docs/redesign/design')
const FONTS_DIRECTORY = join(
  process.cwd(),
  'node_modules/@astryxdesign/theme-neutral',
)
const FRAME_PATH = '/__mockup/frame.html'
const FONTS_PATH = '/__mockup/fonts.css'
const EXTRA_FONTS_DIRECTORY = join(
  process.cwd(),
  'node_modules/@fontsource/figtree',
)
const FONT_FILE_PATH = /\/__mockup\/fonts\/([\w.-]+\.woff2)$/

/**
 * Nothing moves in a still frame: the entrance animations and the CSS
 * transitions of the mockup and of the live page end where they end.
 */
export const FREEZE_MOTION_CSS = `*, *::before, *::after {
  animation: none !important;
  transition: none !important;
  caret-color: transparent !important;
}`

/**
 * The site's text smoothing comes from Astryx's reset (`body`), which the
 * mockup file does not load: without it the two differ at every glyph edge.
 */
const TEXT_SMOOTHING_CSS = 'body { -webkit-font-smoothing: antialiased; }'

/** Lets an opened mockup frame move again, so its motion can be read. */
export async function unfreezeMockup(mockup: Page): Promise<void> {
  await mockup.emulateMedia({ reducedMotion: 'no-preference' })
  await mockup.evaluate(() => {
    for (const style of document.querySelectorAll('style')) {
      if (style.textContent.includes('animation: none !important')) {
        style.remove()
      }
    }
  })
}

/** The mockup file as text (a `docs/redesign/design/<name>.dc.html`). */
export function readMockupSource(name: string): string {
  return readFileSync(join(MOCKUP_DIRECTORY, `${name}.dc.html`), 'utf8')
}

/**
 * Serves one frame of a mockup on the app's own origin (so the fonts are the
 * theme's own files, not a network request) and opens it at a scroll
 * progress (0–1).
 */
export async function openMockupFrame(
  page: Page,
  name: string,
  scrollProgress: number,
  frame: {
    /** Other state keys of the mockup's component (filter, hover, lang…). */
    state?: Record<string, unknown>
    /** The props the mockup is imported with (`slug`). */
    props?: Record<string, unknown>
    /** Changes the mockup's source before it renders (its data). */
    rewrite?: (source: string) => string
  } = {},
): Promise<void> {
  // The mockup component's own state key for the scroll progress is `p`.
  const state = {
    ...Object.fromEntries([['p', scrollProgress]]),
    ...frame.state,
  }
  const source = readMockupSource(name)
  const { styles, body } = renderMockupFrame(
    frame.rewrite?.(source) ?? source,
    state,
    frame.props,
  )
  const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${FONTS_PATH}">${styles}<style>${TEXT_SMOOTHING_CSS}${FREEZE_MOTION_CSS}</style></head><body>${body}</body></html>`
  await page.route(`**${FRAME_PATH}`, (route) =>
    route.fulfill({ contentType: 'text/html', body: html }),
  )
  await page.route(`**${FONTS_PATH}`, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: [
        readFileSync(join(FONTS_DIRECTORY, 'fonts.css'), 'utf8'),
        // The 800 face, which the site loads from @fontsource (globals.css).
        readFileSync(join(EXTRA_FONTS_DIRECTORY, '800.css'), 'utf8').replaceAll(
          'url(./files/',
          'url(./fonts/',
        ),
      ].join('\n'),
    }),
  )
  await page.route(FONT_FILE_PATH, (route) => {
    const file = FONT_FILE_PATH.exec(route.request().url())?.[1] ?? ''
    const directory = file.includes('-800-')
      ? join(EXTRA_FONTS_DIRECTORY, 'files')
      : join(FONTS_DIRECTORY, 'fonts')
    return route.fulfill({
      contentType: 'font/woff2',
      body: readFileSync(join(directory, file)),
    })
  })
  await page.goto(FRAME_PATH)
  await page.evaluate(() => document.fonts.ready)
}
