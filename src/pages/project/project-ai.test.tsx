// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import {
  READY_PROJECT,
  toRenderedText,
} from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { AiContent } from './project-ai'
import { PROJECT_PAGE_COPY } from './project-page-copy'

afterEach(cleanup)

test('a sentence whose figure has no reading is left out, not shown as n/d', async () => {
  renderAtPath(
    <AiContent
      project={{
        ...READY_PROJECT,
        aiShare: null,
        aiDev: [
          { kind: 'text', text: 'Review su due assi. 9 commit su ' },
          { kind: 'unavailable', key: 'sdk-commits' },
          { kind: 'text', text: ' con Claude. Il resto a mano.' },
        ],
        aiProduct: toRenderedText(''),
      }}
      locale="it"
      copy={PROJECT_PAGE_COPY.it}
    />,
    '/lavori/sdk',
  )

  expect(
    await screen.findByText('Review su due assi. Il resto a mano.'),
  ).toBeDefined()
})
