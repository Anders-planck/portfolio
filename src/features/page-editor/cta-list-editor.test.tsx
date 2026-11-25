// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CtaListEditor } from './cta-list-editor'

afterEach(cleanup)

const CTAS = [{ label: 'Tutti i lavori', href: '/lavori' }]

test('an edit hands back the whole list', () => {
  const onChange = vi.fn()
  render(<CtaListEditor ctas={CTAS} onChange={onChange} />)

  fireEvent.change(screen.getByLabelText('Indirizzo'), {
    target: { value: '/note' },
  })

  expect(onChange).toHaveBeenCalledWith([
    { label: 'Tutti i lavori', href: '/note' },
  ])
})

test('an invitation is added empty and removed by name', () => {
  const onChange = vi.fn()
  render(<CtaListEditor ctas={CTAS} onChange={onChange} />)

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
  render(<CtaListEditor ctas={[]} onChange={vi.fn()} />)

  expect(screen.getByText('Nessun invito.')).toBeDefined()
})
