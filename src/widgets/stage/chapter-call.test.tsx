// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ChapterCall } from './chapter-call'

afterEach(cleanup)

test('the call is a link with its label and cursor word', async () => {
  renderAtPath(
    <ChapterCall href="/lavori" label="Guarda i lavori" cursorLabel="Apri" />,
    '/percorso',
  )

  const link = await screen.findByRole('link', { name: 'Guarda i lavori' })
  expect(link.getAttribute('href')).toBe('/lavori')
  expect(link.getAttribute('data-cursor')).toBe('Apri')
})
