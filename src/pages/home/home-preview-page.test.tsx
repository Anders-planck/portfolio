// @vitest-environment happy-dom
import { cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { READY_HOME } from '../../entities/home/home.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomePreviewPage } from './home-preview-page'

const getPreview = vi.hoisted(() => vi.fn())
const getPreviewAppearanceCss = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useAction: () => getPreview }))
vi.mock('../../entities/appearance/get-appearance-css', () => ({
  getAppearanceCss: vi.fn(),
  getPreviewAppearanceCss,
}))

const DRAFT_NOTICE =
  'Stai guardando una bozza: il sito pubblico non è cambiato.'

afterEach(() => {
  cleanup()
  getPreview.mockReset()
  getPreviewAppearanceCss.mockReset()
})

test('a valid link shows Home with the draft, marked as a draft', async () => {
  getPreview.mockResolvedValue({
    status: 'shown',
    collection: 'page',
    home: READY_HOME,
  })
  renderAtPath(<HomePreviewPage token="signed" />, '/')

  expect(await screen.findByText(DRAFT_NOTICE)).toBeDefined()
  expect(
    screen.getByRole('heading', { level: 1, name: 'Software Engineer.' }),
  ).toBeDefined()
  expect(getPreview).toHaveBeenCalledWith({
    token: 'signed',
    locales: ['it', 'en'],
  })
})

test('an expired link says so instead of an old answer', async () => {
  getPreview.mockResolvedValue({ status: 'expired' })
  renderAtPath(<HomePreviewPage token="old" />, '/')

  expect(
    await screen.findByText(
      'Il link di anteprima è scaduto: aprine uno nuovo dal CMS.',
    ),
  ).toBeDefined()
})

test('a link to a document with no draft says so', async () => {
  getPreview.mockResolvedValue({ status: 'no-draft' })
  renderAtPath(<HomePreviewPage token="empty" />, '/')

  expect(
    await screen.findByText('Non c’è nessuna bozza da mostrare.'),
  ).toBeDefined()
})

test('a refused link shows an error', async () => {
  getPreview.mockRejectedValue(new Error('Invalid preview token'))
  renderAtPath(<HomePreviewPage token="forged" />, '/')

  expect(
    await screen.findByText('L’anteprima non si è caricata.'),
  ).toBeDefined()
})

/** A link from Tema: the draft is the appearance, read apart from Home. */
function renderAppearancePreview() {
  getPreview.mockResolvedValue({
    status: 'shown',
    collection: 'appearance',
    home: READY_HOME,
  })
  renderAtPath(<HomePreviewPage token="signed" />, '/')
}

test('a theme draft is called a draft only once it is on the page', async () => {
  let deliver: (css: object) => void = () => undefined
  getPreviewAppearanceCss.mockReturnValue(
    new Promise((resolve) => {
      deliver = resolve
    }),
  )
  renderAppearancePreview()

  await waitFor(() => {
    expect(getPreviewAppearanceCss).toHaveBeenCalled()
    expect(getPreview).toHaveBeenCalled()
  })
  expect(await screen.findByText('Caricamento dell’anteprima…')).toBeDefined()
  expect(screen.queryByText(DRAFT_NOTICE)).toBeNull()

  deliver({ appearance: createAppearance(), css: '' })
  expect(await screen.findByText(DRAFT_NOTICE)).toBeDefined()
})

test.each([
  ['fails', () => Promise.reject(new Error('Convex is down'))],
  ['gets nothing', () => Promise.resolve(null)],
])('a theme draft whose read %s shows an error', async (_, answer) => {
  getPreviewAppearanceCss.mockImplementation(answer)
  renderAppearancePreview()

  expect(
    await screen.findByText('L’anteprima non si è caricata.'),
  ).toBeDefined()
  expect(screen.queryByText(DRAFT_NOTICE)).toBeNull()
})

test('a Home draft does not wait for the appearance', async () => {
  getPreviewAppearanceCss.mockRejectedValue(new Error('Convex is down'))
  getPreview.mockResolvedValue({
    status: 'shown',
    collection: 'page',
    home: READY_HOME,
  })
  renderAtPath(<HomePreviewPage token="signed" />, '/')

  expect(await screen.findByText(DRAFT_NOTICE)).toBeDefined()
})
