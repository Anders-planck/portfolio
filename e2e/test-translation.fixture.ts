import { execFileSync } from 'node:child_process'

interface Document {
  collection: string
  key: string
}

function runConvex(name: string, args: object) {
  execFileSync('bunx', ['convex', 'run', name, JSON.stringify(args)], {
    stdio: 'pipe',
  })
}

/**
 * Runs `check` with one translation of a published document taken away, so
 * its page falls back, then brings the seed's translation back.
 */
export async function withoutTranslation(
  document: Document,
  locale: 'en' | 'fr' | 'de',
  check: () => Promise<void>,
) {
  runConvex('e2e:removeTestTranslation', { document, locale })
  try {
    await check()
  } finally {
    runConvex('e2e:restoreSeedTranslation', { document })
  }
}
