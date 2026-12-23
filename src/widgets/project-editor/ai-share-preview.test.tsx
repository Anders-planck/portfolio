// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { AiSharePreview } from './ai-share-preview'

afterEach(cleanup)

test('the share is shown as a percentage, with the counts and a bar', () => {
  render(<AiSharePreview share={{ countText: '30', total: 40, ratio: 0.75 }} />)

  expect(screen.getByText('75%')).toBeDefined()
  expect(screen.getByText('30 / 40')).toBeDefined()
  expect(
    screen.getByRole('progressbar', {
      name: CMS_PROJECT_MESSAGES.fields.aiShareCount,
    }),
  ).toBeDefined()
})

test('without both readings no figure is drawn', () => {
  render(<AiSharePreview share={null} />)

  expect(
    screen.getByText(CMS_PROJECT_MESSAGES.fields.aiShareEmpty),
  ).toBeDefined()
  expect(screen.queryByRole('progressbar')).toBeNull()
})
