// @vitest-environment happy-dom
import { isNotFound } from '@tanstack/react-router'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

/** What the route's beforeLoad throws, if anything. */
async function readBeforeLoadThrow() {
  const { beforeLoad } = (await import('./demo')).Route.options
  try {
    if (beforeLoad !== undefined) {
      Reflect.apply(beforeLoad, undefined, [])
    }
  } catch (thrown) {
    return thrown
  }
  return undefined
}

test('/demo is not found in a build without the engine demo: the router answers 404', async () => {
  vi.stubEnv('DEV', false)
  vi.stubEnv('VITE_ENGINE_DEMO', '')

  expect(isNotFound(await readBeforeLoadThrow())).toBe(true)
})

test('/demo opens in a build with the engine demo (development, the e2e)', async () => {
  vi.stubEnv('DEV', false)
  vi.stubEnv('VITE_ENGINE_DEMO', 'true')

  expect(await readBeforeLoadThrow()).toBeUndefined()
})
