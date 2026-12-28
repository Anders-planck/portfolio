// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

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
