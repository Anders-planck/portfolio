// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

test.each([
  ['/cms/stati', () => import('./stati')],
  ['/cms/parti', () => import('./parti')],
])(
  '%s is not found in a build without the reference screens',
  async (_, load) => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_CMS_REFERENCE', '')
    const { beforeLoad } = (await load()).Route.options

    expect(() => {
      if (beforeLoad !== undefined) {
        Reflect.apply(beforeLoad, undefined, [])
      }
    }).toThrow()
  },
)
