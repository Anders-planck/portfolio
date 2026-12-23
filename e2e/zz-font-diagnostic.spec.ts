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
  test.setTimeout(240_000)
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
  for (const [width, height] of [[1024, 768], [1280, 720], [1440, 900]] as const) {
    const natural = await load(page, width, height, {})
    const used = [...new Set(natural.fonts.map((u) => new URL(u).pathname))]
    console.log(`DIAG ${width} natural ${total(natural.log)} fonts=${used.join(' ')}`)
    for (const e of natural.log) console.log(`DIAG    ${JSON.stringify(e)}`)
    for (const [name, v] of [['blocked', { block: true }], ['preloaded', { preload: used }], ['natural again', {}], ['slow', { slow: 1000 }], ['slow preloaded', { slow: 1000, preload: used }]] as const) {
      const runs: string[] = []
      for (let i = 0; i < 3; i += 1) runs.push(total((await load(page, width, height, v as any)).log))
      console.log(`DIAG ${width} ${name} ${runs.join(' ')}`)
    }
  }
  // A fallback with Figtree's widths, computed from the fonts this machine has.
  await load(page, 1280, 720, {})
  const measured = await page.evaluate(async () => {
    const text = document.body.innerText.replace(/\s+/g, ' ')
    const canvas = document.createElement('canvas').getContext('2d')!
    const locals = [['Arial', 'Arial', 'Arial Bold'], ['Liberation', 'Liberation Sans', 'Liberation Sans Bold'], ['DejaVu', 'DejaVu Sans', 'DejaVu Sans Bold']]
    const out: any[] = []
    for (const [name, regular, bold] of locals) {
      for (const weight of [400, 500, 600, 700, 800]) {
        const local = weight >= 600 ? bold : regular
        const face = new FontFace(`probe${name}${weight}`, `local('${local}')`, { weight: String(weight) })
        try { await face.load() } catch { continue }
        document.fonts.add(face)
        await document.fonts.load(`${weight} 100px Figtree`)
        canvas.font = `${weight} 100px Figtree`
        const own = canvas.measureText(text)
        canvas.font = `${weight} 100px probe${name}${weight}`
        out.push({ name, weight, local, adjust: own.width / canvas.measureText(text).width, ascent: own.fontBoundingBoxAscent / 100, descent: own.fontBoundingBoxDescent / 100 })
      }
    }
    return out
  })
  console.log(`DIAG metrics ${JSON.stringify(measured)}`)
  const names = [...new Set(measured.map((m: any) => m.name))]
  const pct = (n: number) => `${(n * 100).toFixed(2)}%`
  const style = `<style>${measured.map((m: any) => `@font-face{font-family:'FF ${m.name}';font-weight:${m.weight};src:local('${m.local}');size-adjust:${pct(m.adjust)};ascent-override:${pct(m.ascent / m.adjust)};descent-override:${pct(m.descent / m.adjust)};line-gap-override:0%}`).join('')}*{--font-family-body:Figtree,${names.map((n) => `'FF ${n}'`).join(',')},sans-serif!important;--font-family-heading:var(--font-family-body)!important}</style>`
  for (const path of ['/percorso', '/', '/lavori/sdk']) {
    for (const [width, height] of [[1024, 768], [1280, 720], [1440, 900]] as const) {
      const row: string[] = []
      for (const [name, v] of [['now', {}], ['now slow', { slow: 1000 }], ['fallback', { style }], ['fallback slow', { style, slow: 1000 }]] as const) {
        row.push(`${name}=${total((await load(page, width, height, { ...v, path })).log)}`)
      }
      console.log(`DIAG fix ${path} ${width} ${row.join(' ')}`)
    }
  }
  // What draws the text before the web font: the platform's own fallbacks.
  await load(page, 1280, 720, { block: true })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
  for (const selector of ['h1 span span', 'section p', 'dl dt']) {
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector })
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
    console.log(`DIAG fallback ${selector} ${JSON.stringify(fonts)}`)
  }
})
