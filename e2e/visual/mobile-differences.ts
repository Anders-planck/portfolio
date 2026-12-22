import type { Page } from '@playwright/test'

import { applyCopyDifferences } from './mockup-differences'

/**
 * HomeMobile's words that differ from the live Home: the texts are the
 * published ones (CODING_STANDARDS DATA-05), figures come from a Metric and
 * none is written by hand (ADR 0004).
 */
export async function writeHomeMobileDifferences(mockup: Page) {
  await applyCopyDifferences(mockup, [
    // The seed's heading and lead, without the mockup's counts.
    ['Quattro strati', 'Gli strati'],
    [
      'Leggo il diff prima del merge e cerco cinque problemi:',
      'Leggo il diff prima del merge e cerco questi problemi:',
    ],
    ['Tutti i 9 lavori →', 'Tutti i lavori →'],
    ["03 / Come uso l'AI", '03 / Come uso l’AI'],
    // Under a slab's title the site shows the project's line.
    ['8.489 download/anno', 'TypeScript per Node e React Native'],
    ['Swift · Kotlin · 31/31', 'Swift + Kotlin, un’API sola'],
    ['in produzione · Next 16', 'Cucina in tempo reale'],
  ])
}
