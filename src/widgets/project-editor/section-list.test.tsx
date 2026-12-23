// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CMS_UI_MESSAGES } from '../../shared/ui/cms/cms-ui-messages'
import { SectionList, SectionPanel } from './section-list'
import type { ProjectSection } from './to-project-sections'

const SECTIONS: ProjectSection[] = (['card', 'problem', 'seo'] as const).map(
  (id) => ({
    id,
    mark: id,
    title: `Titolo ${id}`,
    step: `Passo ${id}`,
    summary: `Riassunto ${id}`,
    description: `Descrizione ${id}`,
    fields: <p>{`Campi ${id}`}</p>,
  }),
)

afterEach(cleanup)

test('a row opens its section', () => {
  const onOpenChange = vi.fn()
  render(
    <SectionList
      sections={SECTIONS}
      openId={null}
      changed={new Set()}
      onOpenChange={onOpenChange}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: /Titolo problem/ }))

  expect(onOpenChange).toHaveBeenCalledWith('problem')
})

test('the open section shows its fields and steps around the ends', () => {
  const onOpenChange = vi.fn()
  render(
    <SectionPanel
      sections={SECTIONS}
      openId="card"
      changed={new Set(['card'])}
      onOpenChange={onOpenChange}
    />,
  )
  expect(screen.getByText('Campi card')).toBeDefined()
  expect(screen.getByText(CMS_UI_MESSAGES.sectionChanged)).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: 'Passo seo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Passo problem' }))

  expect(onOpenChange.mock.calls).toEqual([['seo'], ['problem']])
})
