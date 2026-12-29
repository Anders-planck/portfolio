import { expect, type Page, test } from '@playwright/test'

/** The body of every script the Home asks for, until the network is idle. */
async function readHomeScripts(page: Page) {
  const bodies: Promise<string>[] = []
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      bodies.push(response.text())
    }
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  return Promise.all(bodies)
}

test('the Home downloads none of the engine demo and of the reference screens', async ({
  page,
}) => {
  const scripts = await readHomeScripts(page)

  // One sentence of each page's copy, written nowhere else.
  for (const sentence of [
    'Ogni capitolo ha un indirizzo',
    'Righe, pannello e conferma, con i testi delle tavole.',
    'Salvataggio, accanto al titolo',
  ]) {
    expect(
      scripts.filter((script) => script.includes(sentence)).length,
      sentence,
    ).toBe(0)
  }
})

test('the Home downloads no zod: its preview token is checked by a function', async ({
  page,
}) => {
  const scripts = await readHomeScripts(page)

  // `_zod` is the property zod puts on every schema.
  expect(scripts.filter((script) => script.includes('_zod')).length).toBe(0)
})
