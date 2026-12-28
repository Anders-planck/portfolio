import { expect, type Page } from '@playwright/test'

import { waitForEntrances } from '../stillness.fixture'

/** Waits until the page has drawn two more frames. */
const waitForTwoFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  )

/** Opens Lavori and waits for the gallery to have posed its slabs. */
export async function openLavori(page: Page, path = '/lavori') {
  await page.goto(path)
  await expect(
    page.getByRole('main').getByRole('listitem').first(),
  ).toHaveAttribute('data-posed', 'true')
  await waitForEntrances(page)
}

/** Scrolls the gallery to a progress (0 to 1), as the mockup's `p`. */
export async function scrollGalleryTo(page: Page, progress: number) {
  await page
    .getByRole('main')
    .getByRole('region')
    .evaluate((gallery, share) => {
      window.scrollTo(
        0,
        share * (gallery.getBoundingClientRect().height - window.innerHeight),
      )
    }, progress)
  // The pose is written on the frame after the scroll.
  await waitForTwoFrames(page)
}

/**
 * Paints the slabs once more, where they now stand. When only its transform
 * changes, Chromium keeps a slab's earlier paint with the fraction of a pixel
 * it was painted at: on a large screen the row stands at 1130.67px, and a
 * slab turned into place shows ~0.5px off until anything repaints it. A board
 * paints each slab once, at its pose.
 */
export async function repaintSlabs(page: Page) {
  await waitForEntrances(page)
  const outlineSlabs = async (outline: string) => {
    // An outline of no width draws nothing, but repaints what it is on.
    await page
      .getByRole('main')
      .getByRole('listitem')
      .evaluateAll((slabs, value) => {
        for (const element of slabs.flatMap((slab) => [
          ...slab.querySelectorAll<HTMLElement>('*'),
        ])) {
          element.style.outline = value
        }
      }, outline)
    await waitForTwoFrames(page)
  }
  await outlineSlabs('0px solid transparent')
  await outlineSlabs('')
}

/**
 * Lavori's words that differ from mockup Lavori, by slab. Titles: the
 * Madisoft project is told by method only (PLAN "Seed content"). Figures:
 * the seed writes only figures a Metric reads (ADR 0004), and no source has
 * been read on the local backend; Madisoft's manual count replaces the
 * mockup's, and its coverage has no Metric. Kinds: one per project (resolution 12).
 */
const LAVORI_DIFFERENCES: Record<string, Record<string, string>> = {
  madisoft: { '270 PR · copertura 95,6%': '282 PR' },
  sdk: { '8.489 download/anno': 'n/d download/anno' },
  expo: { '2.150 download · 31/31': 'n/d download · n/d' },
  pizzeria: {
    'Next 16 · cucina in tempo reale': 'Cucina in tempo reale',
    '241 commit · 148 test': '',
  },
  parseur: { '4 giorni · live': 'Online' },
  wortschatz: {
    'App personale': 'Progetto mio',
    '167 commit · repo pubblico': 'Repo pubblico',
  },
  bussola: { 'In sviluppo': 'Progetto mio', '650 commit · 678 test': '' },
  comanda: { 'Specifica e design': 'Progetto mio', '300+ schermate': '' },
}

/** Writes the differences above into the mockup, slab by slab. */
export async function writeLavoriDifferences(mockup: Page) {
  await mockup.evaluate((differences) => {
    const replaceIn = (root: Node, words: Record<string, string>) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const text = walker.currentNode
        const replacement = words[text.textContent ?? '']
        if (replacement !== undefined) {
          text.textContent = replacement
        }
      }
    }
    for (const [slug, words] of Object.entries(differences)) {
      // The mobile board links `p-<slug>-mobile.dc.html`.
      const slab = document.querySelector(
        `a[href="p-${slug}.dc.html"], a[href="p-${slug}-mobile.dc.html"]`,
      )
      if (slab !== null) {
        replaceIn(slab, words)
      }
    }
    // Madisoft's title names the employer's domain: replaced by its place,
    // on the slab and on the foot, which names the middle slab.
    const title = document.querySelector('a[href^="p-madisoft"] strong')
    const foot = document.querySelector('[aria-live="polite"] strong')
    if (title !== null) {
      if (foot?.textContent === title.textContent) {
        foot.textContent = 'Madisoft'
      }
      title.textContent = 'Madisoft'
    }
  }, LAVORI_DIFFERENCES)
}
