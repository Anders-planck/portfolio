// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { AiTab } from './ai-tab'
import { CardTab } from './card-tab'
import { ChaptersTab } from './chapters-tab'
import type { ProjectTabProps } from './project-tab-props'
import { SeoTab } from './seo-tab'
import { SlabTab } from './slab-tab'
import { StatsTab } from './stats-tab'

afterEach(cleanup)

function createProps() {
  const props: ProjectTabProps = {
    fields: PROJECT_FIELDS,
    content: PROJECT_CONTENT,
    onFieldsChange: vi.fn(),
    onContentChange: vi.fn(),
    metricChoices: [
      { key: 'sdk-commits', label: 'Commit dell’SDK', display: '157' },
    ],
  }
  return props
}

test('Scheda edits the title and the reserved switch', () => {
  const props = createProps()
  render(<CardTab {...props} />)

  fireEvent.change(screen.getByLabelText('Titolo'), {
    target: { value: 'Altro' },
  })
  fireEvent.click(screen.getByRole('switch', { name: /Progetto riservato/ }))

  expect(props.onContentChange).toHaveBeenCalledWith({ title: 'Altro' })
  expect(props.onFieldsChange).toHaveBeenCalledWith({ visibility: 'reserved' })
})

test('Scheda edits a link without losing the others', () => {
  const props = createProps()
  render(<CardTab {...props} />)

  fireEvent.change(screen.getByLabelText('Repository'), {
    target: { value: 'https://github.com/x/y' },
  })

  expect(props.onFieldsChange).toHaveBeenCalledWith({
    links: { repo: 'https://github.com/x/y', npm: '', live: '' },
  })
})

test('Numeri lists the figures and adds an empty one', () => {
  const props = createProps()
  render(<StatsTab {...props} />)

  expect(screen.getByLabelText<HTMLInputElement>('Valore').value).toBe(
    '{{m:downloads}}',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi un numero' }))

  expect(props.onContentChange).toHaveBeenCalledWith({
    stats: [
      { label: 'download npm', value: '{{m:downloads}}' },
      { label: '', value: '' },
    ],
  })
})

test('Capitoli edits the problem and removes a limit', () => {
  const props = createProps()
  render(<ChaptersTab {...props} />)

  fireEvent.change(screen.getByLabelText('Il problema'), {
    target: { value: 'Un altro problema.' },
  })
  fireEvent.click(
    screen.getByRole('button', { name: 'Rimuovi il limite Solo Expo.' }),
  )

  expect(props.onContentChange).toHaveBeenCalledWith({
    problem: 'Un altro problema.',
  })
  expect(props.onContentChange).toHaveBeenCalledWith({ limits: [] })
})

test('AI edits the product and the development parts', () => {
  const props = createProps()
  render(<AiTab {...props} />)

  fireEvent.change(screen.getByLabelText('AI nello sviluppo'), {
    target: { value: 'Revisione e test.' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({
    aiDev: 'Revisione e test.',
  })
  expect(screen.getByLabelText('AI nel prodotto')).toBeDefined()
})

test('Lastra 3D edits the line and shows the slab as the gallery draws it', () => {
  const props = createProps()
  render(<SlabTab {...props} />)

  fireEvent.change(screen.getByLabelText('Riga sulla lastra'), {
    target: { value: 'Nuova riga' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({ line: 'Nuova riga' })
  expect(screen.getByText('Così appare la lastra')).toBeDefined()
  expect(screen.getByRole('link', { name: /Expo Mutual TLS/ })).toBeDefined()
})

test('SEO edits the title and the description', () => {
  const props = createProps()
  render(<SeoTab {...props} />)

  fireEvent.change(
    screen.getByLabelText('Descrizione per i motori di ricerca'),
    {
      target: { value: 'Descrizione' },
    },
  )

  expect(props.onContentChange).toHaveBeenCalledWith({
    seoDescription: 'Descrizione',
  })
})

test('SEO edits the address of the project in the language', () => {
  const props = createProps()
  render(<SeoTab {...props} />)

  fireEvent.change(screen.getByLabelText('Indirizzo in questa lingua'), {
    target: { value: 'compass' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({ seoSlug: 'compass' })
})

test('AI picks the two metrics of the share and names what they count', () => {
  const props = createProps()
  render(<AiTab {...props} />)

  fireEvent.click(screen.getByRole('combobox', { name: /Totale/ }))
  // Both selectors list the metrics; the total's comes second.
  const option = screen.getAllByRole('option', { name: /Commit dell/ })[1]
  if (option === undefined) {
    throw new Error('the total offers no metric')
  }
  fireEvent.click(option)
  fireEvent.change(screen.getByLabelText('Cosa conta la quota di AI'), {
    target: { value: 'dei commit con un agente' },
  })

  expect(props.onFieldsChange).toHaveBeenCalledWith({
    aiShare: { countMetricKey: '', totalMetricKey: 'sdk-commits' },
  })
  expect(props.onContentChange).toHaveBeenCalledWith({
    aiShareLabel: 'dei commit con un agente',
  })
})
