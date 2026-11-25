// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomePreviewPage } from './home-preview-page'

const getPreview = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useAction: () => getPreview }))

afterEach(() => {
  cleanup()
  getPreview.mockReset()
})

test('a valid link shows Home with the draft, marked as a draft', async () => {
  getPreview.mockResolvedValue({ status: 'shown', home: READY_HOME })
  renderAtPath(<HomePreviewPage token="signed" />, '/')

  expect(
    await screen.findByText(
      'Stai guardando una bozza: il sito pubblico non è cambiato.',
    ),
  ).toBeDefined()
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
