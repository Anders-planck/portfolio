import { expect, type Page } from '@playwright/test'

// eslint-disable-next-line boundaries/dependencies -- the seed says which rows are the seed's
import { SEED_NOTE } from '../convex/model/notes/seed'
// eslint-disable-next-line boundaries/dependencies -- the seed says which rows are the seed's
import { SEED_PROJECTS } from '../convex/model/projects/seed'
import { test } from './cms-test'
import { publishSeedNote } from './note-seed.fixture'
import { waitForStillness } from './stillness.fixture'

/**
 * The Contenuti screens with the seeded content: with every row opened, down
 * to 320px and up to 1180px, names stay readable and nothing scrolls sideways.
 * The seed holds no image: Media's names are not covered here. Rows another
 * spec or an earlier run left on the local backend are not the seed's: they
 * are neither opened nor measured.
 */

/** What scrolls sideways, is broken inside a word, or is cut away. */
function findCut(page: Page, names: readonly string[]) {
  return page.evaluate((names) => {
    const others = [...document.querySelectorAll('main li')].filter(
      (row) =>
        names.length > 0 &&
        !names.some((name) => row.textContent.includes(name)),
    )
    const isOther = (node: Node) => others.some((row) => row.contains(node))
    const overflow =
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
    const found =
      overflow > 0 ? [`the page scrolls sideways by ${String(overflow)}px`] : []
    const cut = [...document.querySelectorAll<HTMLElement>('body *')].filter(
      (box) =>
        box.scrollWidth > box.clientWidth + 1 &&
        box.clientWidth > 1 &&
        box.offsetParent !== null &&
        !isOther(box) &&
        // A field scrolls its own text, which is read by moving through it.
        !box.matches('input, textarea, select, .sr-only, .sr-only *') &&
        // A strip that scrolls on purpose (the filters) is read by moving it.
        ['hidden', 'clip'].includes(getComputedStyle(box).overflowX),
    )
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    )
    const range = document.createRange()
    const whole: string[] = []
    while (walker.nextNode()) {
      const node = walker.currentNode
      const text = node.textContent ?? ''
      if (isOther(node) || cut.some((box) => box.contains(node))) {
        continue
      }
      whole.push(text)
      for (const word of text.matchAll(/\p{L}{2,}/gu)) {
        range.setStart(node, word.index)
        range.setEnd(node, word.index + word[0].length)
        if (range.getClientRects().length > 1) {
          found.push(`broken: ${word[0]}`)
        }
      }
    }
    // On a wide computer a row is one line, as the boards draw it: its facts
    // (the second line, parts joined by a dot) may be cut, its name may not.
    const isWide = window.innerWidth >= 1440
    // A row may cut a name that the same view shows whole somewhere else.
    for (const box of cut) {
      if (
        !(isWide && box.textContent.includes(' · ')) &&
        !whole.some((text) => text.includes(box.textContent))
      ) {
        found.push(
          `cut at ${String(box.clientWidth)}px: ${box.textContent.slice(0, 40)}`,
        )
      }
    }
    return found
  }, names)
}

test.beforeAll(publishSeedNote)

/** Each screen with the seed's names its list shows; an editor has none. */
const SCREENS = [
  {
    path: '/cms/progetti',
    names: SEED_PROJECTS.map(({ content }) => content.title),
  },
  { path: '/cms/progetti/madisoft', names: [] },
  { path: '/cms/note', names: [SEED_NOTE.localeEdit.content.title] },
  { path: `/cms/note/${SEED_NOTE.key}`, names: [] },
]

for (const { path, names } of SCREENS) {
  for (const width of [320, 390, 768, 1024, 1180, 1440]) {
    test(`${path} keeps its names at ${String(width)}px`, async ({
      ownerPage,
    }) => {
      await ownerPage.setViewportSize({ width, height: 900 })
      await ownerPage.goto(path)
      // The note's editor has no rows: its two panels are its buttons.
      const openers = path.startsWith('/cms/note/')
        ? ownerPage
            .getByRole('main')
            .getByRole('button', { name: /^(Impostazioni|Pubblica)$/ })
        : ownerPage
            .getByRole('main')
            .getByRole('listitem')
            .filter({ hasText: new RegExp(names.join('|')) })
            .getByRole('button')
      await expect(openers.first()).toBeVisible()
      // Words are measured in the page's own font, not its fallback.
      await ownerPage.evaluate(() => document.fonts.ready)
      await waitForStillness(ownerPage)
      const problems: Record<string, string[]> = {}
      const closed = await findCut(ownerPage, names)
      if (closed.length > 0) {
        problems.closed = closed
      }
      const count = await openers.count()
      for (let index = 0; index < count; index += 1) {
        const row = openers.nth(index)
        if (!(await row.isVisible())) {
          continue
        }
        await row.click()
        if (await ownerPage.getByRole('button', { name: 'Chiudi' }).count()) {
          await waitForStillness(ownerPage)
          const found = await findCut(ownerPage, names)
          if (found.length > 0) {
            problems[`row ${String(index)}`] = found
          }
          await ownerPage.keyboard.press('Escape')
        }
      }
      expect(problems).toEqual({})
    })
  }
}
