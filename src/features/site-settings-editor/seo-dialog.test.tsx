// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  SITE_SETTINGS_CONTENT,
  SITE_SETTINGS_LIMITS,
} from '../../entities/site-settings/site-settings.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { SeoDialog } from './seo-dialog'
import type { ImageChoices, SeoAssistRequest } from './seo-types'

afterEach(cleanup)
runWithoutWebAnimations()

function renderDialog(page: 'home' | 'project', imageChoices: ImageChoices) {
  const renderAssistant = vi.fn((request: SeoAssistRequest) => request.part)
  render(
    <SeoDialog
      page={page}
      localeName="IT"
      entry={SITE_SETTINGS_CONTENT.seo[page]}
      limits={SITE_SETTINGS_LIMITS}
      imageChoices={imageChoices}
      renderAssistant={renderAssistant}
      onChange={vi.fn()}
      onClose={vi.fn()}
    />,
  )
  return renderAssistant
}

test.each([
  ['loading', 'Caricamento di Media…'],
  ['failed', 'Nessuna immagine'],
] as const)('while Media is %s no image can be chosen', (kind, words) => {
  renderDialog('home', { kind })

  const selector = screen.getByRole('combobox', { name: 'Immagine · Home' })
  expect(
    selector.hasAttribute('disabled') ||
      selector.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  expect(selector.textContent).toContain(words)
})

test('the assistant is offered only where the site has words to write from', () => {
  const onTemplate = renderDialog('project', { kind: 'loading' })
  expect(onTemplate).not.toHaveBeenCalled()
  cleanup()

  expect(renderDialog('home', { kind: 'loading' })).toHaveBeenCalledTimes(2)
})
