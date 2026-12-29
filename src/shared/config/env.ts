// The only module that reads environment values (ARC-08): every other module
// imports them from here, already validated.

/** Public URL of the Convex deployment, baked into the build by Vite. */
export function readConvexUrl(): string {
  const convexUrl = import.meta.env.VITE_CONVEX_URL
  if (convexUrl === undefined || convexUrl === '') {
    throw new Error('VITE_CONVEX_URL is not set; see .env.example')
  }
  return convexUrl
}

/**
 * The production origin (`https://example.com`, no path) from the Worker
 * var `SITE_ORIGIN`, or undefined while it is not set (before the domain
 * exists, and in dev). Server only: Workers fill `process.env` from their
 * vars under `nodejs_compat`. A value that is not a bare origin fails loudly.
 */
export function readSiteOriginSetting(): string | undefined {
  const siteOrigin = process.env.SITE_ORIGIN
  if (siteOrigin === undefined || siteOrigin === '') {
    return undefined
  }
  if (!URL.canParse(siteOrigin) || new URL(siteOrigin).origin !== siteOrigin) {
    throw new Error(
      `SITE_ORIGIN must be a bare origin such as https://example.com, got ${siteOrigin}`,
    )
  }
  return siteOrigin
}

/**
 * Whether the CMS reference screens (sample text, buttons that do nothing)
 * exist: in development and in the e2e build (`VITE_CMS_REFERENCE`), never in
 * what is deployed. Their routes repeat the condition (ADR 0017).
 */
export const HAS_REFERENCE_SCREENS: boolean =
  import.meta.env.DEV || import.meta.env.VITE_CMS_REFERENCE === 'true'

/**
 * Whether /demo, the immersive engine's test page (placeholder copy), exists:
 * in development and in the e2e build (`VITE_ENGINE_DEMO`), whose specs drive
 * the engine there. In what is deployed it answers 404, without its code.
 * Its route repeats the condition (ADR 0017).
 */
export const HAS_ENGINE_DEMO: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENGINE_DEMO === 'true'
