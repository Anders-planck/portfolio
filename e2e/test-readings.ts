import { execFileSync } from 'node:child_process'

/**
 * Gives the automated sources a test backend never reads the mockups' own
 * figures, or takes them back (`e2e:setTestReadings`, convex/e2e.ts).
 */
export function setTestReadings(secret: string, isRecorded: boolean): void {
  execFileSync(
    'bunx',
    [
      'convex',
      'run',
      'e2e:setTestReadings',
      JSON.stringify({ secret, isRecorded }),
    ],
    { stdio: 'pipe' },
  )
}
