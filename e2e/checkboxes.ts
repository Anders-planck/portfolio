import { expect, type Locator, type Page } from '@playwright/test'

/**
 * The boards draw the browser's own checkbox, the theme its copy of it, and
 * three things do not land on the same pixels: a ticked box's four corners
 * (the theme's are rounder), the edges of its tick, and a disabled box on the
 * blue of the open row (the browser's is see-through, the theme's opaque).
 * Only the 18px boxes are left out, and what the mask hides of them is checked
 * by `expectSameCheckboxes`.
 */
export async function toCheckboxMasks(page: Page) {
  const boxes = await page.locator('li .astryx-checkbox-indicator').all()
  const found = await Promise.all(boxes.map((box) => box.boundingBox()))
  return found
    .filter((box) => box !== null)
    .map(({ x: left, y: top, width, height }) => ({ left, top, width, height }))
}

function toCheckboxes(boxes: Locator, inputs: Locator) {
  return boxes.all().then((all) =>
    Promise.all(
      all.map(async (box, row) => ({
        box: await box.boundingBox(),
        checked: await inputs.nth(row).isChecked(),
        disabled: await inputs.nth(row).isDisabled(),
      })),
    ),
  )
}

/** Row by row: the same size and centre within 1px, and the same state. */
export async function expectSameCheckboxes(page: Page, mockup: Page) {
  const drawn = mockup.locator('input[type="checkbox"]')
  const board = await toCheckboxes(drawn, drawn)
  const live = await toCheckboxes(
    page.locator('li .astryx-checkbox-indicator'),
    page.locator('li input[type="checkbox"]'),
  )
  expect(live.length).toBeGreaterThan(0)
  expect(live).toHaveLength(board.length)
  // A ticked box is the boards' ink, border included.
  for (const box of await page
    .locator('li input:checked ~ .astryx-checkbox-indicator')
    .all()) {
    await expect(box).toHaveCSS('border-color', 'rgb(27, 27, 27)')
  }
  for (const [row, { box, checked, disabled }] of live.entries()) {
    const other = board[row]
    expect({ checked, disabled }, `row ${String(row)}`).toEqual({
      checked: other?.checked,
      disabled: other?.disabled,
    })
    for (const [name, of] of Object.entries(MEASURES)) {
      const gap = box && other?.box ? Math.abs(of(box) - of(other.box)) : NaN
      expect(gap, `row ${String(row)}, ${name}`).toBeLessThan(1)
    }
  }
}

type Box = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>

const MEASURES = {
  width: (box: Box) => box.width,
  height: (box: Box) => box.height,
  'centre across': (box: Box) => box.x + box.width / 2,
  'centre down': (box: Box) => box.y + box.height / 2,
}
