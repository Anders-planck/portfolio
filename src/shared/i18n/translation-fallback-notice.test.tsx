// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from './render-at-path.fixture'
import { TranslationFallbackNotice } from './translation-fallback-notice'

afterEach(cleanup)

test.each([
  [
    '/lavori',
    'en',
    'Questa pagina non è ancora tradotta: la leggi in inglese.',
  ],
  [
    '/en/lavori',
    'it',
    'This page is not translated yet: you are reading it in Italian.',
  ],
  [
    '/fr/lavori',
    'en',
    'Cette page n’est pas encore traduite : vous la lisez en anglais.',
  ],
  [
    '/de/lavori',
    'en',
    'Diese Seite ist noch nicht übersetzt: du liest sie auf Englisch.',
  ],
] as const)(
  'on %s the notice names the shown language (%s) in the reader’s language',
  async (path, shownLocale, text) => {
    renderAtPath(<TranslationFallbackNotice shownLocale={shownLocale} />, path)
    expect(await screen.findByText(text)).toBeDefined()
  },
)
