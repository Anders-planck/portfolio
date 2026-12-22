// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { PageOpeningFields } from './page-opening-fields'

afterEach(cleanup)

function renderFields() {
  const onFieldsChange = vi.fn()
  const onContentChange = vi.fn()
  render(
    <PageOpeningFields
      metricChoices={[]}
      fields={{ ...PROJECT_FIELDS, tagColorToken: 'blue' }}
      content={PROJECT_CONTENT}
      onFieldsChange={onFieldsChange}
      onContentChange={onContentChange}
    />,
  )
  return { onFieldsChange, onContentChange }
}

/** Each selector keeps its own list, in the order they are shown. */
async function chooseOption(name: string, selectorIndex: number) {
  const options = await screen.findAllByRole('option', { name })
  fireEvent.click(options.slice(0, selectorIndex + 1).pop() ?? document.body)
}

test('the two texts are saved as they are typed', () => {
  const { onContentChange } = renderFields()

  fireEvent.change(screen.getByLabelText('Quando, in parole'), {
    target: { value: '2026' },
  })
  fireEvent.change(screen.getByLabelText('Fonte dei numeri'), {
    target: { value: 'Fonte: npm' },
  })

  expect(onContentChange.mock.calls).toEqual([
    [{ whenText: '2026' }],
    [{ sourceText: 'Fonte: npm' }],
  ])
})

test('a colour can be chosen, or left to the slab', async () => {
  const { onFieldsChange } = renderFields()

  fireEvent.click(
    screen.getByRole('combobox', { name: /Colore dell’etichetta/ }),
  )
  await chooseOption('Come la lastra', 0)
  fireEvent.click(
    screen.getByRole('combobox', { name: /Colore dell’ultimo passaggio/ }),
  )
  await chooseOption('Arancio', 1)

  expect(onFieldsChange.mock.calls).toEqual([
    [{ tagColorToken: '' }],
    [{ lastStepColorToken: 'orange' }],
  ])
})
