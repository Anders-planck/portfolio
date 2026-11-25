// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HomePreviewLink, toHomePreviewHref } from './home-preview-link'

const createPreviewToken = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => createPreviewToken }))

afterEach(() => {
  cleanup()
  createPreviewToken.mockReset()
})

const HOME_PAGE = { collection: 'page', key: 'home' } as const

test('the preview lives on the site in the locale being edited', () => {
  expect(toHomePreviewHref('a+b', 'it')).toBe('/anteprima?token=a%2Bb')
  expect(toHomePreviewHref('abc', 'en')).toBe('/en/anteprima?token=abc')
})

test('Anteprima signs a link for the document and locale, then offers it', async () => {
  createPreviewToken.mockResolvedValue({ token: 'signed', expiresAt: 1 })
  render(
    <HomePreviewLink document={HOME_PAGE} locale="fr" isDisabled={false} />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Anteprima' }))

  const link = await screen.findByRole('link', { name: /Apri l’anteprima/ })
  expect(link.getAttribute('href')).toBe('/fr/anteprima?token=signed')
  expect(createPreviewToken).toHaveBeenCalledWith({
    ...HOME_PAGE,
    locale: 'fr',
  })
})

test('a link that could not be signed says so', async () => {
  createPreviewToken.mockRejectedValue(new Error('network'))
  render(
    <HomePreviewLink document={HOME_PAGE} locale="it" isDisabled={false} />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Anteprima' }))

  expect(
    await screen.findByText('Anteprima non creata: riprova.'),
  ).toBeDefined()
})
