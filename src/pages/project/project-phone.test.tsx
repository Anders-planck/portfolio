// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import { READY_PROJECT } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectCover } from './project-phone'

afterEach(cleanup)

test('the cover says the place, the year, the line and the proof, hidden from AT', async () => {
  renderAtPath(<ProjectCover project={READY_PROJECT} />, '/lavori/expo')

  const year = await screen.findByText(String(READY_PROJECT.startedOn.year))
  const cover = year.closest('[aria-hidden="true"]')
  expect(cover?.textContent).toContain(
    String(READY_PROJECT.position.index).padStart(2, '0'),
  )
  for (const text of [READY_PROJECT.line, READY_PROJECT.proof]) {
    expect(cover?.textContent).toContain(toPlainTextFromRenderedText(text, ''))
  }
})
