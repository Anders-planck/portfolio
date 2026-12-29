import { createServerFn } from '@tanstack/react-start'
import { ConvexHttpClient } from 'convex/browser'

import { api } from '../../../convex/_generated/api'
import { defaultThemeSlug, themes } from '../../astryx-themes'
import { readConvexUrl } from '../../shared/config/env'
import { log } from '../../shared/server/log'
import type { Appearance } from './appearance'
import { createAppearanceCssCache } from './appearance-css-cache'
import { toThemeCssFromAppearance } from './to-theme-css-from-appearance'

export interface AppearanceCss {
  /** The params the CSS was made from. */
  appearance: Appearance
  css: string
}

const CSS_CACHE = createAppearanceCssCache(4)

/**
 * The CSS of the published appearance (ADR 0010). It runs only on the Worker,
 * so the Astryx generators never ship to the browser. It reads the params
 * itself, from Convex, so a caller cannot make it generate arbitrary CSS.
 * A failure is logged here, on the server, and passed on: the callers keep
 * the page up with the CSS they already have.
 */
export const getAppearanceCss = createServerFn({ method: 'GET' }).handler(
  readPublishedAppearanceCss,
)

/** The server function's body, apart so it can be tested without the RPC. */
export async function readPublishedAppearanceCss(): Promise<AppearanceCss> {
  try {
    return await makePublishedAppearanceCss()
  } catch (error) {
    log('appearance css', error)
    throw error
  }
}

async function makePublishedAppearanceCss(): Promise<AppearanceCss> {
  const appearance = await new ConvexHttpClient(readConvexUrl()).query(
    api.appearance.getPublished,
    {},
  )
  const css = CSS_CACHE.readOrMakeCss(appearance, () =>
    toCssFromAppearance(appearance),
  )
  return { appearance, css }
}

/**
 * The CSS of the draft a preview token opens, or `null` if it opens none.
 * The caller hands in the token only: the params are read here, from Convex,
 * which checks it. Never cached, and POST, so no draft is kept for others.
 */
export const getPreviewAppearanceCss = createServerFn({ method: 'POST' })
  .validator(toPreviewToken)
  .handler(({ data }) => readPreviewAppearanceCss(data.token))

/** The server function's body, apart so it can be tested without the RPC. */
export async function readPreviewAppearanceCss(
  token: string,
): Promise<AppearanceCss | null> {
  try {
    const appearance = await new ConvexHttpClient(readConvexUrl()).action(
      api.appearance.getPreview,
      { token },
    )
    return appearance === null
      ? null
      : { appearance, css: toCssFromAppearance(appearance) }
  } catch (error) {
    log('appearance css', error)
    throw error
  }
}

function toCssFromAppearance(appearance: Appearance): string {
  return toThemeCssFromAppearance(themes[defaultThemeSlug], appearance)
}

/** The input of the preview's server function: its token, a string. */
function toPreviewToken(input: unknown): { token: string } {
  if (
    typeof input !== 'object' ||
    input === null ||
    !('token' in input) ||
    typeof input.token !== 'string'
  ) {
    throw new TypeError('A preview token is a string')
  }
  return { token: input.token }
}
