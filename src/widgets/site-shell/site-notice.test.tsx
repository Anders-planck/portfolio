// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { act } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import type { Locale } from '../../shared/i18n/locale'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { SiteNotice } from './site-notice'

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})
afterEach(() => {
  cleanup()
  setNetwork(true)
  vi.useRealTimers()
})

function passTime(durationMs: number) {
  act(() => {
    vi.advanceTimersByTime(durationMs)
  })
}

const readShown = (container: HTMLElement) => [
  container.querySelector('[data-ritratto]')?.getAttribute('data-ritratto'),
  container.querySelector('p')?.textContent,
]

const WORDS: [Locale, string, string, string, string, string][] = [
  [
    'it',
    'Ciao! Ora il sito è in italiano.',
    'Sei senza rete. Quello che hai già aperto si legge ancora.',
    'Se ti fermi tu, mi fermo anch’io.',
    'Eccomi, ci sono.',
    'Chiudi',
  ],
  [
    'en',
    'Hello! The site is in English now.',
    'You’re offline. You can still read what you’ve already opened.',
    'If you stop, I’ll stop too.',
    'I’m back.',
    'Close',
  ],
  [
    'fr',
    'Bonjour\u00a0! Le site est maintenant en français.',
    'Vous êtes hors ligne. Ce que vous avez déjà ouvert reste lisible.',
    'Si vous faites une pause, moi aussi.',
    'Me revoilà.',
    'Fermer',
  ],
  [
    'de',
    'Hallo! Die Seite ist jetzt auf Deutsch.',
    'Du bist offline. Was du schon geöffnet hast, kannst du weiter lesen.',
    'Wenn du Pause machst, mache ich auch eine.',
    'Da bin ich wieder.',
    'Schließen',
  ],
]

for (const [locale, language, offline, idle, awake, close] of WORDS) {
  test(`${locale}: the portrait greets, loses the network, dozes off and wakes`, async () => {
    const from = locale === 'it' ? '/en/lavori' : '/lavori'
    const { container, router } = renderAtPath(<SiteNotice />, from)
    await screen.findByRole('status')
    expect(container.querySelector('[data-ritratto]')).toBeNull()

    await act(() =>
      router.navigate({
        href: locale === 'it' ? '/lavori' : `/${locale}/lavori`,
      }),
    )
    expect(readShown(container)).toEqual(['lingua', language])
    passTime(8000)
    expect(container.querySelector('[data-ritratto]')).toBeNull()

    setNetwork(false)
    expect(readShown(container)).toEqual(['rete', offline])
    fireEvent.click(screen.getByRole('button', { name: close }))
    expect(container.querySelector('[data-ritratto]')).toBeNull()

    setNetwork(true)
    passTime(60_000)
    expect(readShown(container)).toEqual(['ferma', idle])
    fireEvent.pointerMove(window)
    expect(readShown(container)).toEqual(['sveglio', awake])
    passTime(4000)
    expect(container.querySelector('[data-ritratto]')).toBeNull()
  })
}

test('the network back takes its notice away', async () => {
  const { container } = renderAtPath(<SiteNotice />, '/lavori')
  await screen.findByRole('status')
  setNetwork(false)
  expect(container.querySelector('[data-ritratto="rete"]')).not.toBeNull()
  setNetwork(true)
  expect(container.querySelector('[data-ritratto]')).toBeNull()
})

test('a closed offline notice stays closed in another language, and while still', async () => {
  const { container, router } = renderAtPath(<SiteNotice />, '/lavori')
  await screen.findByRole('status')
  setNetwork(false)
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  await act(() => router.navigate({ href: '/en/lavori' }))
  passTime(60_000)
  expect(container.querySelector('[data-ritratto]')).toBeNull()
})

test('a reader who comes back to stillness is not told twice', async () => {
  const { container } = renderAtPath(<SiteNotice />, '/lavori')
  await screen.findByRole('status')
  passTime(60_000)
  fireEvent.pointerMove(window)
  passTime(120_000)
  expect(container.querySelector('[data-ritratto]')).toBeNull()
})
