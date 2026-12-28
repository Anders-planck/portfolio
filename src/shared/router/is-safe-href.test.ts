import { expect, test } from 'vitest'

import { isSafeHref } from './is-safe-href'

test('web and mail addresses, site paths and anchors can be followed', () => {
  for (const href of [
    'https://github.com/anders',
    'http://example.com',
    'mailto:anders@example.com',
    '/lavori/expo',
    '#contatti',
  ]) {
    expect(isSafeHref(href), href).toBe(true)
  }
})

test('scripts, other hosts, bare domains and hidden characters cannot', () => {
  for (const href of [
    'javascript:alert(1)',
    'data:text/html,x',
    '//evil.com',
    '/\\evil.com',
    '/\tevil.com',
    'github.com/anders',
    'non un url',
  ]) {
    expect(isSafeHref(href), href).toBe(false)
  }
})
