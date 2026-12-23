/* eslint-disable */
// TEMPORARY: prints what moves on /percorso; removed before the final commit.
import { type Page, test } from '@playwright/test'

async function load(page: Page, width: number, height: number, v: { block?: boolean; preload?: string[]; slow?: number; style?: string; path?: string }) {
  const path = v.path ?? '/percorso'
  await page.setViewportSize({ width, height })
  await page.unrouteAll()
  await page.route(/\.js(\?|$)/, async (r) => { await new Promise((s) => setTimeout(s, 500)); await r.continue() })
  const fonts: string[] = []
  await page.route(/\.woff2?(\?|$)/, async (r) => {
    fonts.push(r.request().url())
    if (v.block) return r.abort()
    if (v.slow) await new Promise((s) => setTimeout(s, v.slow))
    await r.continue()
  })
  if (v.preload || v.style) {
    await page.route((u) => u.pathname === path, async (r) => {
      const res = await r.fetch()
      const links = (v.preload ?? []).map((u) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${u}">`).join('')
      await r.fulfill({ response: res, body: (await res.text()).replace('<head>', `<head>${links}`).replace('</head>', `${v.style ?? ''}</head>`) })
    })
  }
  await page.goto(path)
  await page.waitForTimeout(2200 + (v.slow ?? 0))
  return { fonts, log: await page.evaluate(() => (window as any).log) }
}

test('diagnose /percorso shifts', async ({ page }) => {
  test.setTimeout(600_000)
  await page.addInitScript(() => {
    const w = window as any
    w.log = []
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as any[]) w.log.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), s: e.sources.map((s: any) => { const el = s.node?.nodeType === 1 ? s.node : s.node?.parentElement; const r = (q: DOMRectReadOnly) => [q.x, q.y, q.width, q.height].map(Math.round).join(','); return `${el?.tagName} "${(el?.textContent ?? '').slice(0, 24)}" ${r(s.previousRect)}->${r(s.currentRect)}` }) })
    }).observe({ type: 'layout-shift', buffered: true })
    document.fonts.addEventListener('loadingdone', (e: any) => w.log.push({ t: Math.round(performance.now()), fonts: e.fontfaces.length }))
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.log.push({ t: Math.round(e.startTime), paint: e.name }) }).observe({ type: 'paint', buffered: true })
  })
  const total = (log: any[]) => log.reduce((a, e) => a + (e.v ?? 0), 0).toFixed(4)
  for (const path of ['/percorso', '/', '/lavori/sdk', '/en/percorso', '/fr/percorso', '/fr']) {
    for (const [width, height] of [[1024, 768], [1280, 720], [1440, 900]] as const) {
      const row: string[] = []
      for (const [name, v] of [['natural', {}], ['slow', { slow: 1000 }], ['blocked', { block: true }]] as const) {
        const result = await load(page, width, height, { ...v, path })
        row.push(`${name}=${total(result.log)}`)
        if (name === 'slow' && Number(total(result.log)) > 0.002) for (const e of result.log) if (e.v) console.log(`DIAG    ${JSON.stringify(e)}`)
      }
      console.log(`DIAG after ${path} ${width} ${row.join(' ')}`)
    }
  }
})
