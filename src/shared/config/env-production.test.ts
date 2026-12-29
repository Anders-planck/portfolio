import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

import { expect, test } from 'vitest'

// The committed file alone, which every production build reads, whatever the
// shell or .env.local hold. Without the media origins the CSP blocks every image.
const committed = parseEnv(readFileSync('.env.production', 'utf8'))

test('the committed .env.production gives every production build the media origins', () => {
  expect(committed.VITE_MEDIA_ORIGIN).toBe('https://media.planck-anders.com')
  expect(committed.VITE_MEDIA_UPLOAD_ORIGIN).toBe(
    'https://3befb59e22cf928c0fc1ff2afe626650.r2.cloudflarestorage.com',
  )
})

test('the committed file never names Convex: a build without it fails at once', () => {
  expect(committed.VITE_CONVEX_URL).toBeUndefined()
})
