// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CmsErrorBoundary } from './cms-error-boundary'
import { toErrorCode } from './to-error-code'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function Broken(): never {
  throw new Error('media is undefined')
}

test('a screen that breaks says so inside the shell, in Italian', async () => {
  // React reports the caught error; the screen is what is tested.
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  renderAtPath(
    <CmsErrorBoundary>
      <Broken />
    </CmsErrorBoundary>,
    '/cms/media',
  )

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Questa schermata non si è aperta',
    }),
  ).toBeDefined()
  expect(
    screen.getByText(
      'Qualcosa si è rotto mentre la caricavo. Quello che avevi già salvato è al sicuro: ricarica la pagina o torna alla Panoramica.',
    ),
  ).toBeDefined()
  expect(screen.getByRole('button', { name: 'Ricarica' })).toBeDefined()
  expect(
    screen
      .getByRole('link', { name: 'Vai alla Panoramica' })
      .getAttribute('href'),
  ).toBe('/cms')
  expect(
    screen.getByText(
      `Codice dell’errore: ${toErrorCode(new Error('media is undefined'))}`,
    ),
  ).toBeDefined()
})
