// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useEffect, useRef, useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { CmsSections } from './cms-sections'

afterEach(cleanup)

const section = (id: string, title: string) => ({
  id,
  title,
  mark: id,
  summary: `Cosa c’è in ${title}`,
  description: title,
  fields: <p>Campi di {title}</p>,
})

const SECTIONS = [section('01', 'Scheda'), section('02', 'Numeri')]

function Editor() {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <CmsSections
      label="Sezioni"
      sections={SECTIONS}
      openId={openId}
      onOpenChange={setOpenId}
    />
  )
}

test('a row opens the panel with that section’s fields', () => {
  render(<Editor />)
  expect(screen.queryByText('Campi di Scheda')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: /Scheda/ }))

  expect(screen.getByText('Campi di Scheda')).toBeDefined()
})

test('the foot of the panel moves to the next section, around the end', () => {
  render(<Editor />)
  fireEvent.click(screen.getByRole('button', { name: /^Numeri/ }))

  const panel = screen.getByRole('complementary', { name: 'Numeri' })
  const last = [...panel.querySelectorAll('button')].slice(-1)
  for (const next of last) {
    fireEvent.click(next)
  }

  expect(screen.getByText('Campi di Scheda')).toBeDefined()
})

/** Keeps its text to itself and saves it when it leaves, as an autosave does. */
function Draft({
  row,
  onSave,
}: {
  row: string
  onSave: (row: string, text: string) => void
}) {
  const [text, setText] = useState('')
  const latest = useRef('')
  useEffect(
    () => () => {
      if (latest.current !== '') {
        onSave(row, latest.current)
      }
    },
    [row, onSave],
  )
  return (
    <input
      aria-label="Testo"
      value={text}
      onChange={(event) => {
        latest.current = event.target.value
        setText(event.target.value)
      }}
    />
  )
}

test('text typed before switching rows is saved to its row only', () => {
  const saved = vi.fn()
  function Drafts() {
    const [openId, setOpenId] = useState<string | null>('01')
    return (
      <CmsSections
        label="Sezioni"
        sections={SECTIONS.map((each) => ({
          ...each,
          fields: <Draft row={each.id} onSave={saved} />,
        }))}
        openId={openId}
        onOpenChange={setOpenId}
      />
    )
  }
  render(<Drafts />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Testo' }), {
    target: { value: 'per la scheda' },
  })

  for (const row of screen.getAllByRole('button', { name: /^Numeri/ })) {
    fireEvent.click(row)
    break
  }

  expect(screen.getByRole('textbox', { name: 'Testo' })).toHaveProperty(
    'value',
    '',
  )
  cleanup()
  expect(saved.mock.calls).toEqual([['01', 'per la scheda']])
})
