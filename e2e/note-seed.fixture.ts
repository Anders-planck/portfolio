import { execFileSync } from 'node:child_process'

/** The mockup's published note; publishing it again does nothing. */
export function publishSeedNote() {
  execFileSync('bunx', ['convex', 'run', 'seed:publishSeedNote'], {
    stdio: 'pipe',
  })
}
