import { expect, test } from '@playwright/test'

test('a built script is kept for good, since its name changes with its content', async ({
  request,
}) => {
  const page = await (await request.get('/')).text()
  const script = /\/assets\/[\w-]+\.js/.exec(page)?.[0]
  expect(script).toMatch(/^\/assets\//)
  const response = await request.get(String(script))
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toBe(
    'public, max-age=31536000, immutable',
  )
})

test('the portrait’s strips are kept for a day, so they are there without a network', async ({
  request,
}) => {
  const response = await request.get('/ritratto/a-rete.webp')
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toBe('public, max-age=86400')
})
