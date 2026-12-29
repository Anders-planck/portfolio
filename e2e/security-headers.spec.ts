import { expect, type Page } from '@playwright/test'

import { test } from './cms-test'
import { publishSeedNote } from './note-seed.fixture'

test.beforeAll(publishSeedNote)

/** The directives of a policy, by name, each with its sources. */
function readDirectives(policy: string) {
  return new Map(
    policy
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .filter(([name]) => name !== undefined && name !== '')
      .map(([name, ...sources]) => [name, sources]),
  )
}

function readNonce(policy: string) {
  const scriptSources = readDirectives(policy).get('script-src') ?? []
  return scriptSources
    .find((source) => source.startsWith("'nonce-"))
    ?.slice("'nonce-".length, -1)
}

for (const path of ['/', '/cms', '/pagina-che-non-esiste']) {
  test(`${path} answers with the security headers`, async ({ request }) => {
    const headers = (await request.get(path)).headers()
    const policy = headers['content-security-policy'] ?? ''
    const directives = readDirectives(policy)

    const scriptSources = directives.get('script-src') ?? []
    expect(scriptSources).toContain("'self'")
    expect(readNonce(policy)).toBeTruthy()
    expect(scriptSources).not.toContain("'unsafe-inline'")
    expect(scriptSources).not.toContain("'unsafe-eval'")
    expect(directives.get('object-src')).toEqual(["'none'"])
    expect(directives.get('base-uri')).toEqual(["'self'"])
    expect(directives.get('form-action')).toEqual(["'self'"])
    expect(directives.get('frame-ancestors')).toEqual(["'none'"])
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['permissions-policy']).toContain('camera=()')
    expect(headers['strict-transport-security']).toBe('max-age=31536000')
    // The page carries its request's nonce: no shared cache may keep it.
    expect(headers['cache-control']).toBe('private, no-cache')
  })
}

test('every request has its own nonce, on every script of its page', async ({
  request,
}) => {
  const pages = await Promise.all(
    [0, 1].map(async () => {
      const response = await request.get('/')
      return {
        nonce: readNonce(response.headers()['content-security-policy'] ?? ''),
        html: await response.text(),
      }
    }),
  )

  expect(pages[0]?.nonce).toBeTruthy()
  expect(pages[0]?.nonce).not.toBe(pages[1]?.nonce)
  for (const { nonce, html } of pages) {
    const scripts = [...html.matchAll(/<script\b([^>]*)>/g)]
      .map(([, attributes]) => attributes ?? '')
      // JSON-LD is data, which no policy runs.
      .filter((attributes) => !attributes.includes('application/ld+json'))
    expect(scripts.length).toBeGreaterThan(0)
    expect(
      scripts.filter(
        (attributes) => !attributes.includes(`nonce="${String(nonce)}"`),
      ),
    ).toEqual([])
  }
})

/** Collects what the policy blocks, which Chrome reports on the console. */
function watchViolations(page: Page) {
  const violations: string[] = []
  page.context().on('console', (message) => {
    if (message.text().includes('Content Security Policy')) {
      violations.push(`${message.page()?.url() ?? ''}: ${message.text()}`)
    }
  })
  return violations
}

/** Opens a page, scrolls it to the end so its images load, and lets it settle. */
async function visit(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
  await page.waitForLoadState('networkidle')
}

const PUBLIC_PAGES = [
  '/',
  '/en/',
  '/fr/',
  '/de/',
  '/lavori',
  '/lavori/sdk',
  '/note',
  '/note/review-agenti',
  '/percorso',
  '/pagina-che-non-esiste',
]

test('no public page breaks the policy', async ({ page }) => {
  const violations = watchViolations(page)

  for (const path of PUBLIC_PAGES) {
    await visit(page, path)
  }

  expect(violations).toEqual([])
})

test('signing in breaks no policy, up to GitHub', async ({ page }) => {
  const violations = watchViolations(page)
  await page.route('https://github.com/**', (route) => route.abort())

  await visit(page, '/cms')
  await page.getByRole('button', { name: 'Accedi con GitHub' }).click()
  await page.waitForLoadState('networkidle')

  expect(violations).toEqual([])
})

const CMS_PAGES = [
  '/cms',
  '/cms/pagine',
  '/cms/progetti',
  '/cms/progetti/mtls',
  '/cms/note',
  '/cms/note/note-0000',
  '/cms/percorso',
  '/cms/profilo',
  '/cms/media',
  '/cms/navigazione',
  '/cms/tema',
  '/cms/animazioni',
  '/cms/scena',
  '/cms/traduzioni',
  '/cms/fonti',
  '/cms/regole',
  '/cms/pubblica',
  '/cms/cronologia',
  '/cms/attivita',
  '/cms/sessioni',
  '/cms/cestino',
  '/cms/stati',
  '/cms/parti',
]

const ONE_PIXEL_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

test('no CMS page breaks the policy', async ({ ownerPage }) => {
  test.setTimeout(120_000)
  const violations = watchViolations(ownerPage)

  for (const path of CMS_PAGES) {
    await visit(ownerPage, path)
  }

  expect(violations).toEqual([])
})

test('an upload and its thumbnail break no policy', async ({ ownerPage }) => {
  const violations = watchViolations(ownerPage)

  await visit(ownerPage, '/cms/media')
  const fileChooser = ownerPage.waitForEvent('filechooser')
  await ownerPage.getByRole('button', { name: 'Carica un file' }).click()
  await (
    await fileChooser
  ).setFiles({
    name: 'csp-check.png',
    mimeType: 'image/png',
    buffer: Buffer.from(ONE_PIXEL_PNG, 'base64'),
  })
  await expect(ownerPage.getByText('csp-check.png caricato.')).toBeVisible()
  // The thumbnail comes from the media's origin.
  await visit(ownerPage, '/cms/media')

  expect(violations).toEqual([])
})

test('the Home preview breaks no policy', async ({ ownerPage }) => {
  const violations = watchViolations(ownerPage)

  await visit(ownerPage, '/cms/pagine')
  await ownerPage.getByRole('button', { name: 'Anteprima' }).click()
  const [preview] = await Promise.all([
    ownerPage.context().waitForEvent('page'),
    ownerPage.getByRole('link', { name: /Apri l’anteprima/ }).click(),
  ])
  await expect(
    preview.getByText(
      'Stai guardando una bozza: il sito pubblico non è cambiato.',
    ),
  ).toBeVisible()
  await preview.waitForLoadState('networkidle')

  expect(violations).toEqual([])
})
