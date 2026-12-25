// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { AiFields } from './ai-fields'
import { ArchitectureFields } from './architecture-fields'
import { CardFields } from './card-fields'
import { LimitsFields } from './limits-fields'
import { ProblemFields } from './problem-fields'
import type { ProjectTabProps } from './project-tab-props'
import { SeoFields } from './seo-fields'
import { SlabFields } from './slab-fields'
import { StatsFields } from './stats-fields'

afterEach(cleanup)

function createProps() {
  const props: ProjectTabProps = {
    fields: PROJECT_FIELDS,
    content: PROJECT_CONTENT,
    onFieldsChange: vi.fn(),
    onContentChange: vi.fn(),
    aiShare: null,
    metricChoices: [
      { key: 'sdk-commits', label: 'Commit dell’SDK', display: '157' },
    ],
  }
  return props
}

test('Scheda edits the title and the reserved switch', () => {
  const props = createProps()
  render(<CardFields {...props} />)

  fireEvent.change(screen.getByLabelText('Titolo'), {
    target: { value: 'Altro' },
  })
  fireEvent.click(screen.getByRole('switch', { name: /Progetto riservato/ }))

  expect(props.onContentChange).toHaveBeenCalledWith({ title: 'Altro' })
  expect(props.onFieldsChange).toHaveBeenCalledWith({ visibility: 'reserved' })
})

test('Scheda edits a link without losing the others', () => {
  const props = createProps()
  render(<CardFields {...props} />)

  fireEvent.change(screen.getByLabelText('Repository'), {
    target: { value: 'https://github.com/x/y' },
  })

  expect(props.onFieldsChange).toHaveBeenCalledWith({
    links: { repo: 'https://github.com/x/y', npm: '', live: '' },
  })
})

const ADDRESS = { projectKey: 'mtls', locale: 'en' } as const

function renderStats(props: ProjectTabProps, label = '') {
  const onChange = vi.fn()
  render(
    <StatsFields
      {...props}
      newStat={{ stat: { label, value: '' }, onChange }}
    />,
  )
  return onChange
}

test('Numeri lists the figures and adds the one composed', () => {
  const props = createProps()
  const onChange = renderStats(props, 'commit')

  expect(screen.getByText('{{m:downloads}}')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi un numero' }))

  expect(props.onContentChange).toHaveBeenCalledWith({
    stats: [
      { label: 'download npm', value: '{{m:downloads}}' },
      { label: 'commit', value: '' },
    ],
  })
  expect(onChange).toHaveBeenCalledWith({ label: '', value: '' })
})

test('a number’s row opens its label and value, and can be removed', () => {
  const props = createProps()
  renderStats(props)

  fireEvent.click(screen.getByRole('button', { name: /^download npm/ }))
  const editor = screen.getByRole('listitem', { name: 'Modifica il numero' })
  fireEvent.change(within(editor).getByLabelText('Valore'), {
    target: { value: '{{m:sdk-commits}}' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({
    stats: [{ label: 'download npm', value: '{{m:sdk-commits}}' }],
  })
  fireEvent.click(
    screen.getByRole('button', { name: 'Rimuovi il numero download npm' }),
  )
  expect(props.onContentChange).toHaveBeenCalledWith({ stats: [] })
})

test('Numeri says when there is none, and keeps the text about their source', () => {
  const props = createProps()
  props.content = { ...props.content, stats: [] }
  renderStats(props)

  expect(screen.getByText('Nessun numero ancora.')).toBeDefined()
  fireEvent.change(screen.getByLabelText('Fonte dei numeri'), {
    target: { value: 'Fonte: npm' },
  })
  expect(props.onContentChange).toHaveBeenCalledWith({
    sourceText: 'Fonte: npm',
  })
})

test('the problem is edited and a limit removed', () => {
  const props = createProps()
  render(<ProblemFields {...props} />)
  render(<LimitsFields {...props} />)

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

test('a list takes no more than eight', () => {
  const props = createProps()
  props.content = {
    ...props.content,
    limits: ['1', '2', '3', '4', '5', '6', '7', '8'],
  }
  render(<LimitsFields {...props} />)

  expect(
    screen.queryByRole('button', { name: 'Aggiungi un limite' }),
  ).toBeNull()
})

test('a step is added, edited and put in evidence', () => {
  const props = createProps()
  render(<ArchitectureFields {...props} />)

  fireEvent.click(screen.getByRole('switch', { name: 'In evidenza' }))
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi un passaggio' }))

  const step = PROJECT_CONTENT.architecture[0]
  expect(props.onContentChange).toHaveBeenCalledWith({
    architecture: [{ ...step, isEmphasis: true }],
  })
  expect(props.onContentChange).toHaveBeenCalledWith({
    architecture: [step, { title: '', detail: '', isEmphasis: false }],
  })
})

test('the last step’s colour is chosen, or left to the slab', () => {
  const props = createProps()
  props.fields = { ...props.fields, lastStepColorToken: 'blue' }
  render(<ArchitectureFields {...props} />)

  expect(
    screen.getByRole('button', { name: 'Blu' }).getAttribute('aria-pressed'),
  ).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'Arancio' }))
  fireEvent.click(screen.getByRole('button', { name: 'Come la lastra' }))
  fireEvent.click(screen.getByRole('button', { name: 'Velo neutro' }))

  expect(vi.mocked(props.onFieldsChange).mock.calls).toEqual([
    [{ lastStepColorToken: 'orange' }],
    [{ lastStepColorToken: '' }],
    [{ lastStepColorToken: 'neutral' }],
  ])
})

test('the tag’s colour is chosen, or left to the slab', () => {
  const props = createProps()
  props.fields = { ...props.fields, tagColorToken: 'blue' }
  render(<SlabFields {...props} />)

  fireEvent.click(
    screen.getByRole('combobox', { name: /Colore dell’etichetta/ }),
  )
  fireEvent.click(screen.getByRole('option', { name: 'Come la lastra' }))

  expect(props.onFieldsChange).toHaveBeenCalledWith({ tagColorToken: '' })
})

test('Scheda keeps the words that replace the period', () => {
  const props = createProps()
  render(<CardFields {...props} />)

  fireEvent.change(screen.getByLabelText('Quando, in parole'), {
    target: { value: '2026' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({ whenText: '2026' })
})

test('Scheda says the period in words right after the dates and «In corso»', () => {
  render(<CardFields {...createProps()} />)

  const words = screen.getByLabelText('Quando, in parole')
  const ongoing = screen.getByRole('switch', { name: /In corso/ })
  const organization = screen.getByLabelText('Organizzazione')
  const follows = (first: Element, second: Element) =>
    (first.compareDocumentPosition(second) &
      Node.DOCUMENT_POSITION_FOLLOWING) !==
    0
  expect(follows(ongoing, words)).toBe(true)
  expect(follows(words, organization)).toBe(true)
})

test('AI edits the product and the development parts', () => {
  const props = createProps()
  render(<AiFields {...props} />)

  fireEvent.change(screen.getByLabelText('AI nello sviluppo'), {
    target: { value: 'Revisione e test.' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({
    aiDev: 'Revisione e test.',
  })
  expect(screen.getByLabelText('AI nel prodotto')).toBeDefined()
})

test('Lastra 3D edits the line and shows the slab with its figures', () => {
  const props = createProps()
  props.content = { ...props.content, proof: '{{m:sdk-commits}} commit' }
  render(<SlabFields {...props} />)

  fireEvent.change(screen.getByLabelText('Riga sulla lastra'), {
    target: { value: 'Nuova riga' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Viola' }))

  expect(props.onContentChange).toHaveBeenCalledWith({ line: 'Nuova riga' })
  expect(props.onFieldsChange).toHaveBeenCalledWith({ colorToken: 'purple' })
  expect(
    screen.getByRole('img', { name: 'Così appare la lastra' }).textContent,
  ).toContain('157 commit')
})

test('SEO shows the address and what a search engine would list', () => {
  const props = createProps()
  render(<SeoFields {...props} address={ADDRESS} />)

  expect(screen.getByText('anders/planck › en › lavori › mtls')).toBeDefined()
  expect(screen.getByText('Expo Mutual TLS · Anders Planck')).toBeDefined()
})

test('SEO edits the title and the description', () => {
  const props = createProps()
  render(
    <SeoFields {...props} address={{ projectKey: 'mtls', locale: 'en' }} />,
  )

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

test('an SEO title from the assistant shows in its field and takes typing', () => {
  function Editor() {
    const [content, setContent] = useState(createProps().content)
    return (
      <SeoFields
        {...createProps()}
        content={content}
        onContentChange={(changes) => {
          setContent((held) => ({ ...held, ...changes }))
        }}
        address={{ projectKey: 'mtls', locale: 'en' }}
        renderAssistant={({ field, onApply }) =>
          field === 'seoTitle' ? (
            <button
              type="button"
              onClick={() => {
                onApply('Proposta')
              }}
            >
              Accetta
            </button>
          ) : null
        }
      />
    )
  }
  render(<Editor />)
  const title = screen.getByLabelText('Titolo per i motori di ricerca')

  fireEvent.click(screen.getByRole('button', { name: 'Accetta' }))
  expect(title).toHaveProperty('value', 'Proposta')

  fireEvent.change(title, { target: { value: 'Proposta!' } })
  expect(title).toHaveProperty('value', 'Proposta!')
})

test('SEO edits the address of the project in the language', () => {
  const props = createProps()
  render(
    <SeoFields {...props} address={{ projectKey: 'mtls', locale: 'en' }} />,
  )

  fireEvent.change(screen.getByLabelText('Indirizzo in questa lingua'), {
    target: { value: 'compass' },
  })

  expect(props.onContentChange).toHaveBeenCalledWith({ seoSlug: 'compass' })
})

test('AI picks the two metrics of the share and names what they count', () => {
  const props = createProps()
  render(<AiFields {...props} />)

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

test('the problem title reached from Controlli takes the focus and says its error under it', () => {
  const error =
    'Manca il titolo del problema: senza, il progetto non si pubblica.'
  render(
    <ProblemFields
      {...createProps()}
      fieldErrors={{ problemTitle: error }}
      reachedField="problemTitle"
    />,
  )

  const title = screen.getByLabelText('Titolo del problema')
  expect(document.activeElement).toBe(title)
  expect(title.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText(error)).toBeDefined()
  // The problem itself has no error and is not reached.
  expect(
    screen.getByLabelText('Il problema').getAttribute('aria-invalid'),
  ).toBeNull()
})
