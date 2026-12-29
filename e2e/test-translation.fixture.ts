import { execFileSync } from 'node:child_process'

type TranslatedLocale = 'en' | 'fr' | 'de'

function setTestTranslation(
  document: { collection: string; key: string },
  locale: TranslatedLocale,
  isPresent: boolean,
) {
  execFileSync(
    'bunx',
    [
      'convex',
      'run',
      'e2e:setTestTranslation',
      JSON.stringify({ document, locale, isPresent }),
    ],
    { stdio: 'pipe' },
  )
}

/**
 * Runs `check` with one translation of a published document taken away, so
 * its page falls back, then brings the seed's translation back.
 */
export async function withoutTranslation(
  document: { collection: string; key: string },
  locale: TranslatedLocale,
  check: () => Promise<void>,
) {
  setTestTranslation(document, locale, false)
  try {
    await check()
  } finally {
    setTestTranslation(document, locale, true)
  }
}
