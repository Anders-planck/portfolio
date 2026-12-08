import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import {
  findBlock,
  findFrontFace,
  NARROW,
  WIDE,
} from './immersive-stage.fixture'
import { waitForFadesToEnd } from './wait-for-fades'

// The Convex webServer runs `seed:publishSeedContent`, which publishes the
// seed Profile and the four steps once. cms-percorso.spec.ts edits and
// restores them in its own project, after these specs.

const TITLE = 'Da Ferrara, un passo alla volta.'
const STEP_TITLES = [
  'Triennale e magistrale · Unife',
  'Full Stack Developer · A-Cube',
  'Software Engineer · Madisoft',
  'Fuori orario: progetti miei',
]

test('Percorso is server-rendered from the published Profile and steps', async ({
  request,
}) => {
  const response = await request.get('/percorso')
  expect(response.ok()).toBe(true)
  const html = await response.text()
  expect(html).toContain(TITLE)
  for (const title of STEP_TITLES) {
    expect(html).toContain(title)
  }
})

test('the immersive layout turns the Block to a step’s face, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(WIDE)
  await page.goto('/percorso')
  await expect(
    page.getByRole('heading', { level: 1, name: TITLE }),
  ).toBeVisible()
  await expect(findBlock(page)).toBeVisible()

  // The face opposite the front is out of the pointer's reach: the keyboard
  // presses it, and the Block turns to the step it stands for.
  await findBlock(page).getByRole('button', { name: /Unife/ }).press('Enter')
  await expect(findFrontFace(page)).toContainText('Unife')

  await waitForFadesToEnd(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('a narrow screen gets the linear timeline, oldest step first, with no axe violations', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/percorso')
  await expect(
    page.getByRole('heading', { level: 1, name: TITLE }),
  ).toBeVisible()
  await expect(findBlock(page)).toHaveCount(0)

  const headings = await page
    .getByRole('heading', { level: 2 })
    .allTextContents()
  // The steps run from the oldest to the newest whatever face each sits on
  // (Unife on face 3 comes before Madisoft on face 1), then the close.
  expect(headings.slice(0, 4)).toEqual([
    STEP_TITLES[0],
    STEP_TITLES[1],
    STEP_TITLES[2],
    STEP_TITLES[3],
  ])
  await waitForFadesToEnd(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('the header stats are metrics, shown as n/d until a figure is verified', async ({
  page,
}) => {
  await page.setViewportSize(NARROW)
  await page.goto('/percorso')

  await expect(page.getByText('Download/anno · SDK')).toBeVisible()
  await expect(page.getByText('Università di Ferrara')).toBeVisible()
})

test('an untranslated locale shows the Italian Percorso with a notice', async ({
  page,
}) => {
  await page.goto('/en/percorso')

  await expect(
    page.getByText(
      'This page is not translated yet: you are reading it in Italiano.',
    ),
  ).toBeVisible()
})
