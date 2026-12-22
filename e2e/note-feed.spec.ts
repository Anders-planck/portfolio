import { expect, test } from '@playwright/test'

// The run is off the production host, so the feed has no items (as the
// sitemap has no addresses); the unit tests cover what an item holds.
test('each language serves its RSS feed, announced by the Note pages', async ({
  request,
}) => {
  for (const prefix of ['', '/en']) {
    const feed = await request.get(`${prefix}/note/rss.xml`)
    expect(feed.status()).toBe(200)
    expect(feed.headers()['content-type']).toBe(
      'application/rss+xml; charset=utf-8',
    )
    const xml = await feed.text()
    expect(xml).toContain('<rss version="2.0">')
    expect(xml).not.toContain('<item>')

    const html = await (await request.get(`${prefix}/note`)).text()
    expect(html).toMatch(
      new RegExp(
        `<link rel="alternate" type="application/rss\\+xml"[^>]*href="[^"]*${prefix}/note/rss\\.xml"`,
      ),
    )
  }
  expect((await request.get('/it/note/rss.xml')).status()).toBe(404)
  expect((await request.get('/xx/note/rss.xml')).status()).toBe(404)
})

test('the Feed RSS link of the list opens the feed itself', async ({
  page,
}) => {
  await page.goto('/note')
  const [response] = await Promise.all([
    page.waitForResponse((answer) => answer.url().endsWith('/note/rss.xml')),
    page.getByRole('main').getByRole('link', { name: 'Feed RSS' }).click(),
  ])
  expect(response.request().resourceType()).toBe('document')
})
