// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { useFieldInError } from '../../entities/draft/entry-errors'
import { HeldTexts } from '../../entities/draft/held-texts'
import { CtaListEditor } from './cta-list-editor'

afterEach(cleanup)

const CTAS = [{ label: 'Tutti i lavori', href: '/lavori' }]

test('an edit hands back the whole list', () => {
  const onChange = vi.fn()
  render(<CtaListEditor field="ctas" ctas={CTAS} onChange={onChange} />)

  fireEvent.change(screen.getByLabelText('Indirizzo'), {
    target: { value: '/note' },
  })

  expect(onChange).toHaveBeenCalledWith([
    { label: 'Tutti i lavori', href: '/note' },
  ])
})

test('an address that cannot be opened stays, marked, and is never saved', () => {
  const onChange = vi.fn()
  render(<CtaListEditor field="ctas" ctas={CTAS} onChange={onChange} />)

  const href = screen.getByLabelText('Indirizzo')
  fireEvent.change(href, { target: { value: '//altro.sito' } })

  expect((href as HTMLInputElement).value).toBe('//altro.sito')
  expect(href.getAttribute('aria-invalid')).toBe('true')
  expect(
    screen.getAllByText(
      'Un indirizzo non si può aprire: usa https://, mailto: o un /percorso del sito.',
    ),
  ).not.toHaveLength(0)
  expect(onChange).not.toHaveBeenCalled()
})

test('an invitation is added empty and removed by name', () => {
  const onChange = vi.fn()
  render(<CtaListEditor field="ctas" ctas={CTAS} onChange={onChange} />)

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi invito' }))
  fireEvent.click(
    screen.getByRole('button', { name: 'Rimuovi Tutti i lavori' }),
  )

  expect(onChange.mock.calls).toEqual([
    [[...CTAS, { label: '', href: '' }]],
    [[]],
  ])
})

test('with no invitation it says so', () => {
  render(<CtaListEditor field="ctas" ctas={[]} onChange={vi.fn()} />)

  expect(screen.getByText('Nessun invito.')).toBeDefined()
})

test('removing a row keeps the other row’s inputs, with their focus', () => {
  const ctas = [
    { label: 'Uno', href: '/uno' },
    { label: 'Due', href: '/due' },
  ]
  function Harness() {
    const [list, setList] = useState(ctas)
    return <CtaListEditor field="ctas" ctas={list} onChange={setList} />
  }
  render(<Harness />)
  const second = screen.getAllByLabelText('Indirizzo')[1]
  second?.focus()

  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi Uno' }))

  expect(screen.getByLabelText('Indirizzo')).toBe(second)
  expect(document.activeElement).toBe(second)
})

/** Two invitations on a page that holds their refused addresses. */
function renderHeld(
  ctas = [
    { label: 'Uno', href: '/a' },
    { label: 'Due', href: '/b' },
  ],
) {
  function FieldInError() {
    return <p>Campo in errore: {useFieldInError() ?? 'nessuno'}</p>
  }
  function Harness() {
    const [list, setList] = useState(ctas)
    return (
      <HeldTexts scope="it">
        <CtaListEditor field="ctas" ctas={list} onChange={setList} />
        <FieldInError />
      </HeldTexts>
    )
  }
  render(<Harness />)
  const addresses = () =>
    screen
      .getAllByLabelText<HTMLInputElement>('Indirizzo')
      .map(({ value }) => value)
  const type = (at: number, value: string) => {
    const input = screen.getAllByLabelText('Indirizzo')[at]
    if (input === undefined) {
      throw new Error(`no address ${String(at)}`)
    }
    fireEvent.change(input, { target: { value } })
  }
  return { addresses, type }
}

test('a removed row takes its refused address with it', () => {
  const { addresses, type } = renderHeld()
  type(1, '//x')

  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi Due' }))

  expect(addresses()).toEqual(['/a'])
  expect(screen.getByText(/^Campo in errore/).textContent).toBe(
    'Campo in errore: nessuno',
  )
})

test('removing another row leaves the refused address with its own row', () => {
  const { addresses, type } = renderHeld()
  type(1, '//x')

  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi Uno' }))
  expect(addresses()).toEqual(['//x'])
})

test('a refused address does not pass to an empty row left behind', () => {
  const empty = renderHeld([
    { label: 'Uno', href: '' },
    { label: 'Due', href: '' },
  ])
  empty.type(0, '//x')
  fireEvent.click(screen.getByRole('button', { name: 'Rimuovi Uno' }))
  expect(empty.addresses()).toEqual([''])
})
