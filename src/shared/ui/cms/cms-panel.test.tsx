// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test } from 'vitest'

import { CmsPanel } from './cms-panel'

afterEach(cleanup)

function Opener() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button
        onClick={() => {
          setIsOpen(true)
        }}
      >
        Apri
      </button>
      <CmsPanel
        isOpen={isOpen}
        title="Scheda"
        onClose={() => {
          setIsOpen(false)
        }}
      >
        <input aria-label="Titolo" />
      </CmsPanel>
    </>
  )
}

function open() {
  const opener = screen.getByRole('button', { name: 'Apri' })
  opener.focus()
  fireEvent.click(opener)
  return opener
}

test('opening the panel moves focus into it', () => {
  render(<Opener />)
  open()

  const panel = screen.getByRole('complementary', { name: 'Scheda' })
  expect(panel.contains(document.activeElement)).toBe(true)
})

test('Escape closes the panel and gives focus back to what opened it', () => {
  render(<Opener />)
  const opener = open()

  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })

  expect(screen.queryByRole('complementary', { name: 'Scheda' })).toBeNull()
  expect(document.activeElement).toBe(opener)
})

test('the close button closes the panel', () => {
  render(<Opener />)
  open()

  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))

  expect(screen.queryByRole('complementary', { name: 'Scheda' })).toBeNull()
})
