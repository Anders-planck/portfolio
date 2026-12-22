// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test } from 'vitest'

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
