import { expect, test } from 'vitest'

import { toFontsHref } from './to-fonts-href'

const SYSTEM = { heading: 'ui-monospace', body: 'SF Mono', code: 'Georgia' }

test('the families the site chose come from Google Fonts with display swap', () => {
  const href = toFontsHref({
    heading: 'Inter',
    body: 'Inter',
    code: 'JetBrains Mono',
  })

  expect(href).toBe(
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap',
  )
})

test('a family used twice is asked for once', () => {
  const href = toFontsHref({
    heading: 'Inter',
    body: 'Inter',
    code: 'SF Mono',
  })

  expect(href?.match(/family=/g)).toHaveLength(1)
})

test('the published defaults need no request: the theme ships Figtree', () => {
  const href = toFontsHref({
    heading: 'Figtree',
    body: 'Figtree',
    code: 'SF Mono',
  })

  expect(href).toBeUndefined()
})

test('system families need no request', () => {
  expect(toFontsHref(SYSTEM)).toBeUndefined()
})
