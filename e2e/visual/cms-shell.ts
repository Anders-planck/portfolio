import { expect, type Locator, type Page } from '@playwright/test'

import type { MaskedArea } from './pixel-diff'

/**
 * What every CMS fidelity spec does the same way while the shell (sidebar,
 * top bar) is a later ticket's.
 */

/**
 * The shell's differences, written into the mockup: no top bar, the sidebar
 * as wide as the live one, and the autosave indicator where "Salva in bozza"
 * stands (resolution 14).
 */
export async function writeShellDifferences(
  mockup: Page,
  { navWidth, saveStatus }: { navWidth: number; saveStatus: string },
): Promise<void> {
  await mockup.addStyleTag({
    content: `.top{display:none}.side{flex:0 0 ${String(navWidth)}px}`,
  })
  const saves = await mockup.evaluate((status) => {
    const links = [...document.querySelectorAll('.head a')].filter(
      (link) => link.textContent === 'Salva in bozza',
    )
    const indicator = document.createElement('span')
    indicator.textContent = status
    indicator.setAttribute(
      'style',
      'display:inline-flex;align-items:center;font-weight:500',
    )
    links[0]?.replaceWith(indicator)
    return links.length
  }, saveStatus)
  expect(saves).toBe(1)
}

/**
 * The shell's sidebar, and "Pubblica", which stands under the last card until
 * the shell has its top bar (mockup "Pubblica · 3").
 */
export async function toShellMasks(
  page: Page,
  navWidth: number,
): Promise<MaskedArea[]> {
  const height = page.viewportSize()?.height ?? 0
  const publish = await page
    .getByRole('button', { name: 'Pubblica', exact: true })
    .boundingBox()
  const sidebar = { left: 0, top: 0, width: navWidth, height }
  if (publish === null || publish.y >= height) {
    return [sidebar]
  }
  // Whole pixels around the button: a mask edge off the grid lets it through.
  const left = Math.floor(publish.x) - 1
  const top = Math.floor(publish.y) - 1
  const width = Math.ceil(publish.width) + 3
  return [sidebar, { left, top, width, height: Math.ceil(publish.height) + 3 }]
}

/** The box of each control the mockup draws natively, on whole pixels. */
export async function toControlAreas(controls: Locator): Promise<MaskedArea[]> {
  const all = await controls.all()
  return Promise.all(
    all.map(async (control) => {
      const box = await control.boundingBox()
      if (box === null) {
        throw new Error('a control is not on the page')
      }
      const left = Math.floor(box.x)
      const top = Math.floor(box.y)
      const width = Math.ceil(box.width) + 6
      return { left, top, width, height: Math.ceil(box.height) + 1 }
    }),
  )
}
