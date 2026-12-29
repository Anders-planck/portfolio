import { resolve } from 'node:path'

import { defineConfig, devices, type Project } from '@playwright/test'

// The e2e run needs a Convex backend. Locally and in CI it is the anonymous
// local backend (`CONVEX_AGENT_MODE=anonymous convex dev`), so no login is needed.
// E2E_CONVEX_PORT and E2E_APP_PORT move both servers, so runs from two
// worktrees at once do not collide; the defaults are Convex's and Vite's.

// On Linux, Chromium gives text on an opaque card coloured (subpixel) edges and
// the same text in a mockup's layer grey ones, which no comparison survives:
// this fontconfig file draws both grey. The browsers inherit it.
process.env.FONTCONFIG_FILE = resolve('e2e/visual/grey-text.fonts.conf')

const CONVEX_PORT = Number(process.env.E2E_CONVEX_PORT ?? '3210')
const APP_PORT = process.env.E2E_APP_PORT ?? '4173'
// The fake R2 server (scripts/fake-r2) sits after the backend's site port.
const FAKE_R2_PORT = CONVEX_PORT + 2
const fakeR2Origin = `http://127.0.0.1:${String(FAKE_R2_PORT)}`
const convexUrl =
  process.env.VITE_CONVEX_URL ?? `http://127.0.0.1:${String(CONVEX_PORT)}`

// The CMS tests sign in through the test-only sign-in (convex/e2e.ts), which
// works only on a loopback backend; these values are not secrets.
const e2eEnv = {
  E2E_CONVEX_PORT: String(CONVEX_PORT),
  // One test owner per worker (e2e/cms-test.ts), more than any run uses.
  E2E_OWNER_GITHUB_IDS: Array.from({ length: 32 }, (_, index) =>
    String(1_000_001 + index),
  ).join(','),
  E2E_SIGN_IN_SECRET: 'local-e2e-sign-in-secret-loopback-only',
  // Salt of the local backend's reserved-term hashes; its terms are synthetic.
  E2E_RESERVED_TERMS_SALT: 'local-e2e-reserved-terms-salt-loopback-only',
  E2E_FAKE_R2_ORIGIN: fakeR2Origin,
  // The AI assistant answers from a fake model on the local backend (ADR 0011).
  E2E_AI_PROVIDER: 'fake',
}

const SEED_CONTENT_SPECS =
  /((lavori|note|nota)-(fidelity|details)|(mobile|cms-shell|cms-parts|cms-qualita|cms-content|cms-projects|cms-progetto|cms-note|cms-media|cms-publishing)-fidelity|cms-content-names)\.spec\.ts/

/** The «not translated» notice, on pages that lose their translation. */
const UNTRANSLATED_SPECS = [
  'untranslated.spec.ts',
  'translation-fallback-notice.spec.ts',
]

/** The project pages against their mockups (`project-mockup.fixture.ts`). */
const PROJECT_MOCKUP_SPECS =
  /project-(fidelity|computed|motion|mobile|mobile-motion)\.spec\.ts/

// The options `e2e/cms-test.ts` declares (config may not import e2e code).
/**
 * CI splits the run over machines, each with its own backend: E2E_SKIP names
 * the projects another machine runs. What waited for a skipped project waits
 * for that project's own dependencies instead, so the order holds.
 */
const skippedProjects = process.env.E2E_SKIP?.split(',') ?? []

function withoutSkipped<T extends Project>(projects: T[]): T[] {
  const resolveDependency = (name: string): string[] =>
    skippedProjects.includes(name)
      ? (
          projects.find((project) => project.name === name)?.dependencies ?? []
        ).flatMap(resolveDependency)
      : [name]
  return projects
    .filter(({ name }) => !skippedProjects.includes(name ?? ''))
    .map((project) => ({
      ...project,
      dependencies: [
        ...new Set(project.dependencies?.flatMap(resolveDependency)),
      ],
    }))
}

export default defineConfig<{ convexUrl: string; testSignInSecret: string }>({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: 'on-first-retry',
    convexUrl,
    testSignInSecret: e2eEnv.E2E_SIGN_IN_SECRET,
  },
  projects: withoutSkipped([
    {
      // Takes a translation away from pages every locale's specs read, and
      // brings it back: it runs first and alone, while no draft is open.
      name: 'untranslated',
      use: { ...devices['Desktop Chrome'] },
      testMatch: UNTRANSLATED_SPECS,
      workers: 1,
    },
    {
      // Pages compared with their mockups on the seeded content alone: they
      // run before any spec that writes content.
      name: 'seed-content',
      use: { ...devices['Desktop Chrome'] },
      testMatch: SEED_CONTENT_SPECS,
      dependencies: ['untranslated'],
    },
    {
      // The project pages against their mockups, still on the seeded content.
      name: 'project-fidelity',
      use: { ...devices['Desktop Chrome'] },
      testMatch: PROJECT_MOCKUP_SPECS,
      dependencies: ['seed-content'],
    },
    {
      // Uploads a CV and publishes the Profile with it, so the header's CV
      // button (magnetic in motion.spec.ts) exists for the other specs.
      name: 'media',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'cms-media.spec.ts',
      dependencies: ['project-fidelity'],
    },
    {
      // The phone boards that show the CV: after its upload, before the specs
      // that rewrite Home.
      name: 'phones-with-cv',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'mobile-cv-fidelity.spec.ts',
      dependencies: ['media'],
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: [
        SEED_CONTENT_SPECS,
        'appearance.spec.ts',
        'site-settings.spec.ts',
        'cms-media.spec.ts',
        PROJECT_MOCKUP_SPECS,
        'immersive-performance.spec.ts',
        'cms-home.spec.ts',
        'cms.spec.ts',
        'cms-projects.spec.ts',
        'cms-percorso.spec.ts',
        'cms-publish.spec.ts',
        'mobile-cv-fidelity.spec.ts',
        ...UNTRANSLATED_SPECS,
      ],
      dependencies: ['phones-with-cv'],
    },
    {
      // Counts React commits of a page, so no other spec may publish (a
      // published change re-renders every open page) while it runs.
      name: 'performance',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'immersive-performance.spec.ts',
      dependencies: [
        'chromium',
        'cms-home',
        'cms-percorso',
        'cms-projects',
        'cms-publish',
      ],
    },
    {
      // Scans the project list for axe violations, so it runs alone, after
      // the specs that create projects: a row added mid-scan re-enables the
      // button above it, which axe then reads half faded.
      name: 'cms-projects',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'cms-projects.spec.ts',
      dependencies: ['chromium'],
    },
    {
      // Publishing Home (order, visibility, scene) or the Profile's contact
      // label changes what the specs that read Home see, so they run alone,
      // after them.
      name: 'cms-home',
      use: { ...devices['Desktop Chrome'] },
      testMatch: ['cms-home.spec.ts', 'cms.spec.ts'],
      dependencies: ['chromium'],
    },
    {
      // Publishing steps and the Profile's header changes Percorso and Home's
      // timeline, so it runs alone, after the specs that read them.
      name: 'cms-percorso',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'cms-percorso.spec.ts',
      dependencies: ['chromium', 'cms-home'],
    },
    {
      // Publishes a note and takes the whole site back to the release before
      // it, so no other spec may publish while it runs: it goes last of the
      // content specs.
      name: 'cms-publish',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'cms-publish.spec.ts',
      dependencies: ['chromium', 'cms-home', 'cms-percorso', 'cms-projects'],
    },
    {
      // Publishing an appearance changes every open page (colours included),
      // so it runs alone, after the specs that check pages, e.g. with axe.
      name: 'appearance',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'appearance.spec.ts',
      dependencies: ['performance'],
    },
    {
      // Hides a menu item, switches a language off and adds a redirect, so it
      // runs alone, after every spec that reads those.
      name: 'site-settings',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'site-settings.spec.ts',
      dependencies: ['appearance'],
    },
  ]),
  webServer: [
    {
      // Before the backend: its media env points here.
      command: `bun scripts/fake-r2/fake-r2-server.ts ${String(FAKE_R2_PORT)}`,
      url: `${fakeR2Origin}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      // First the local backend's env (convex.config.ts needs it to push;
      // the script refuses any other deployment). The site port (HTTP
      // actions) sits next to the cloud port, as by default.
      // `e2e:seedTestDeployment` gives the automated sources the mockups'
      // figures (no network) and publishes the seed once (a no-op afterwards).
      command: `bun scripts/local-convex/prepare-local-convex.ts && bunx convex dev --tail-logs disable --local-cloud-port ${String(CONVEX_PORT)} --local-site-port ${String(CONVEX_PORT + 1)} --run e2e:seedTestDeployment`,
      env: { CONVEX_AGENT_MODE: 'anonymous', ...e2eEnv },
      url: `${convexUrl}/version`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      // Production build served by workerd, the Cloudflare Workers runtime.
      command: `bun run build && bunx vite preview --port ${APP_PORT} --strictPort`,
      // The reference screens of the boards and the engine demo (/demo) are
      // not in the deployed build.
      env: {
        VITE_CONVEX_URL: convexUrl,
        VITE_CMS_REFERENCE: 'true',
        VITE_ENGINE_DEMO: 'true',
        // The CSP's media origins: the fake R2 serves and takes the files.
        VITE_MEDIA_ORIGIN: fakeR2Origin,
        VITE_MEDIA_UPLOAD_ORIGIN: fakeR2Origin,
      },
      url: `http://localhost:${APP_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
})
