import { expect, test } from 'vitest'

import { defaultThemeSlug, themes } from '../../astryx-themes'
import { createAppearance } from './appearance.fixture'
import { toThemeCssFromAppearance } from './to-theme-css-from-appearance'

const BASE_THEME = themes[defaultThemeSlug]

function renderCss(change: Parameters<typeof createAppearance>[0]): string {
  return toThemeCssFromAppearance(BASE_THEME, createAppearance(change))
}

/** Every value `css` declares for `token`, in order. */
function readTokenValues(css: string, token: string): string[] {
  return [...css.matchAll(new RegExp(`\\s${token}: ([^;]+);`, 'g'))].flatMap(
    ([, value]) => (value === undefined ? [] : [value]),
  )
}

function readTokenValue(css: string, token: string): string | undefined {
  return readTokenValues(css, token)[0]
}

test('the CSS sits in the astryx-theme layer, scoped to the theme', () => {
  const css = renderCss({})
  expect(css.startsWith('@layer astryx-theme {')).toBe(true)
  expect(css).toContain('@scope ([data-astryx-theme="portfolio"])')
})

test('the type scale grows from basePx with ratio', () => {
  const css = renderCss({ theme: { basePx: 20, ratio: 1.5 } })
  expect(readTokenValue(css, '--_scaled-font-size-base')).toMatch(
    /^min\(calc\(1\.25rem \*/,
  )
  expect(readTokenValue(css, '--_scaled-font-size-lg')).toMatch(
    /^min\(calc\(1\.875rem \*/,
  )
})

test('a new type scale keeps the base theme heading weights everywhere', () => {
  const weights = readTokenValues(
    renderCss({ theme: { basePx: 20, ratio: 1.5 } }),
    '--text-heading-3-weight',
  )
  // The root and the touch adaptation both declare it.
  expect(weights.length).toBeGreaterThan(1)
  expect(new Set(weights)).toEqual(
    new Set([BASE_THEME.tokens['--text-heading-3-weight']]),
  )
})

test('a new type scale keeps the base theme weight and line height of the display type', () => {
  const css = renderCss({ theme: { basePx: 20, ratio: 1.5 } })
  expect(readTokenValue(css, '--text-display-1-leading')).toBe(
    BASE_THEME.tokens['--text-display-1-leading'],
  )
  expect(readTokenValue(css, '--text-display-1-weight')).toBe(
    BASE_THEME.tokens['--text-display-1-weight'],
  )
})

test('the display line height is the base theme’s on touch pointers too', () => {
  const css = renderCss({ theme: { basePx: 20, ratio: 1.5 } })
  const values = readTokenValues(css, '--text-display-1-leading')
  // Astryx's touch adaptation resets it; the last declaration is the theme's.
  expect(values.at(-1)).toBe(BASE_THEME.tokens['--text-display-1-leading'])
})

test('touch pointers get the published type scale, not one of their own', () => {
  const css = renderCss({ theme: { basePx: 16, ratio: 1.25 } })
  // The last declaration is the touch adaptation's.
  expect(readTokenValues(css, '--_scaled-font-size-5xl').at(-1)).toContain(
    '3.815rem',
  )
})

test('the type scale is exact: 12.8px stays 12.8px, not 13px', () => {
  const css = renderCss({ theme: { basePx: 16, ratio: 1.25 } })
  expect(readTokenValue(css, '--_scaled-font-size-sm')).toContain('(0.8rem *')
  expect(readTokenValue(css, '--_scaled-font-size-5xl')).toContain(
    '(3.815rem *',
  )
})

test('fonts set the family tokens, with fallbacks', () => {
  const css = renderCss({
    theme: {
      fonts: { body: 'IBM Plex Sans', heading: 'Georgia', code: 'Menlo' },
    },
  })
  expect(readTokenValue(css, '--font-family-body')).toMatch(
    /^"IBM Plex Sans", /,
  )
  expect(readTokenValue(css, '--font-family-heading')).toMatch(/^Georgia, /)
  expect(readTokenValue(css, '--font-family-code')).toMatch(/^Menlo, /)
})

test('only Figtree has stand-ins of its own widths while it loads', () => {
  const css = renderCss({
    theme: { fonts: { body: 'Figtree', heading: 'Inter', code: 'Menlo' } },
  })
  expect(readTokenValue(css, '--font-family-body')).toMatch(
    /^Figtree, "Figtree Fallback", "Figtree Fallback DejaVu", /,
  )
  expect(readTokenValue(css, '--font-family-heading')).not.toContain('Fallback')
})

test('touch pointers get the published fonts too', () => {
  const css = renderCss({
    theme: { fonts: { body: 'Figtree', heading: 'Figtree', code: 'Menlo' } },
  })
  expect(readTokenValues(css, '--font-family-code').at(-1)).toMatch(/^Menlo, /)
})

test('the radius multiplier scales the theme radii but not none or full', () => {
  const doubled = renderCss({ theme: { radiusMultiplier: 2 } })
  expect(readTokenValue(renderCss({}), '--radius-element')).toBe('12px')
  expect(readTokenValue(doubled, '--radius-element')).toBe('24px')
  expect(readTokenValue(doubled, '--radius-none')).toBe('0px')
  expect(readTokenValue(doubled, '--radius-full')).toBe('9999px')
})

test('tempo scales the theme durations and reaches the springs', () => {
  const css = renderCss({ motion: { tempo: 1.5 } })
  expect(readTokenValue(css, '--duration-fast')).toBe('263ms')
  expect(readTokenValue(css, '--duration-medium')).toBe('615ms')
  expect(readTokenValue(css, '--_astryx-motion-tempo')).toBe('1.5')
})

test('character changes the entrance curve', () => {
  const expressive = readTokenValue(
    renderCss({ motion: { character: 'expressive' } }),
    '--ease-entrance',
  )
  expect(expressive).toBeDefined()
  expect(expressive).not.toBe(readTokenValue(renderCss({}), '--ease-entrance'))
})

test('the same params always give the same CSS', () => {
  expect(renderCss({ theme: { basePx: 18 } })).toBe(
    renderCss({ theme: { basePx: 18 } }),
  )
})

test('nothing in the CSS can close the style element it goes into', () => {
  // Convex refuses this name; the generator stays safe without that check.
  const css = renderCss({
    theme: {
      fonts: {
        body: 'x</style><script>alert(1)</script>',
        heading: 'Figtree',
        code: 'ui-monospace',
      },
    },
  })
  expect(css).not.toContain('</')
  // Media queries keep their range syntax.
  expect(css).toContain('(width < 1024px)')
})

test('the cursor sizes become custom properties of the themed element, the card tilt does not', () => {
  const css = renderCss({
    motion: {
      cursor: {
        isEnabled: true,
        ringInertia: 0.2,
        ringDiameterPx: 40,
        linkDiameterPx: 60,
        labelDiameterPx: 90,
      },
      cardTilt: { pitchDeg: 3, yawDeg: 5 },
    },
  })
  expect(css).toContain('--site-cursor-ring: 40px')
  expect(css).toContain('--site-cursor-link: 60px')
  expect(css).toContain('--site-cursor-label: 90px')
  // Only the Lavori gallery's script reads the tilt (use-motion-settings).
  expect(css).not.toContain('tilt')
  // Over a label: Percorso and a project page, then a slab (mockups).
  expect(css).toContain('--site-cursor-page: 94px')
  expect(css).toContain('--site-cursor-wide: 98px')
})

test('the published delays, at the published tempo, become custom properties', () => {
  const css = renderCss({
    motion: { tempo: 1.5, lineDelayMs: 80, staggerDelayMs: 40 },
  })
  expect(css).toContain('--site-line-delay: 120ms')
  expect(css).toContain('--site-stagger-delay: 60ms')
})
