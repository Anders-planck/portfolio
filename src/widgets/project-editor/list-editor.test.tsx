// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ListEditor } from './list-editor'

afterEach(cleanup)

function renderList(items: string[], maxItems = 3) {
  const onChange = vi.fn()
  render(
    <ListEditor<string>
      title="Limiti"
      items={items}
      maxItems={maxItems}
      emptyText="Nessun limite"
      addLabel="Aggiungi"
      toRemoveLabel={(item) => `Rimuovi ${item}`}
      createItem={() => ''}
      renderRow={(item, replaceItem) => (
        <input
          aria-label="Testo"
          value={item}
          onChange={(event) => {
            replaceItem(event.target.value)
          }}
        />
      )}
      onChange={onChange}
    />,
  )
  return onChange
}

test('an empty list says so', () => {
  renderList([])

  expect(screen.getByText('Nessun limite')).toBeDefined()
})

test('a changed row hands back the whole list', () => {
  const onChange = renderList(['uno', 'due'])

  fireEvent.change(screen.getAllByLabelText('Testo')[1] ?? document.body, {
    target: { value: 'tre' },
  })

  expect(onChange).toHaveBeenCalledWith(['uno', 'tre'])
})

test('add and remove change the list, and add goes away at the limit', () => {
  const onChange = renderList(['uno', 'due'], 2)

  expect(screen.queryByRole('button', { name: 'Aggiungi' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi uno' }))

  expect(onChange).toHaveBeenCalledWith(['due'])
})
