// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { ProjectPreview } from './project-preview'

// happy-dom rejects the `finished` promise of the animations a
// SegmentedControl cancels on unmount; without Web Animations it does not
// animate.
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    value: undefined,
    configurable: true,
  })
})
afterAll(() => {
  if (animate !== undefined) {
    Object.defineProperty(Element.prototype, 'animate', animate)
  }
})
afterEach(cleanup)

test('Telefono shows the page as a phone lays it out: the slab, no Block', () => {
  render(
    <ProjectPreview
      fields={PROJECT_FIELDS}
      content={{ ...PROJECT_CONTENT, line: 'Una riga sola', proof: '8 commit' }}
      onFieldsChange={vi.fn()}
      onContentChange={vi.fn()}
      aiShare={null}
      metricChoices={[]}
    />,
  )
  const block = { name: /^Il blocco/ }
  const cover = { name: /^La lastra/ }
  expect(screen.getByRole('img', block)).toBeTruthy()
  expect(screen.queryByRole('img', cover)).toBeNull()

  fireEvent.click(screen.getByRole('radio', { name: 'Telefono' }))

  expect(screen.queryByRole('img', block)).toBeNull()
  expect(screen.getByRole('img', cover).textContent).toContain('Una riga sola')
  expect(screen.getByRole('img', cover).textContent).toContain('8 commit')
})

test('a problem with no title says so where its heading goes', () => {
  render(
    <ProjectPreview
      fields={PROJECT_FIELDS}
      content={{ ...PROJECT_CONTENT, problemTitle: '' }}
      onFieldsChange={vi.fn()}
      onContentChange={vi.fn()}
      aiShare={null}
      metricChoices={[]}
    />,
  )

  expect(screen.getByText('Titolo mancante')).toBeDefined()
})
