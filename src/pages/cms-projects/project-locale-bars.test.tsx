// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectLocaleBars } from './project-locale-bars'

afterEach(cleanup)

test('each language is written or still missing', async () => {
  renderAtPath(<ProjectLocaleBars locales={['it']} />, '/cms/progetti')

  expect(await screen.findAllByText('pronta')).toHaveLength(1)
  expect(screen.getAllByText('manca')).toHaveLength(3)
})
