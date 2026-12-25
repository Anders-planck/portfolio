// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { CmsPanel } from './cms-panel'

afterEach(cleanup)

/** `hasPanel` false: the panel leaves with the layout, the opener stays. */
function Opener({ hasPanel = true }: { hasPanel?: boolean }) {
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
      {hasPanel && (
        <CmsPanel
          isOpen={isOpen}
          itemKey="a"
          title="Scheda"
          onClose={() => {
            setIsOpen(false)
          }}
        >
          <input aria-label="Titolo" />
        </CmsPanel>
      )}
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

test('a panel closed scrolls to its opener; one that leaves does not', () => {
  const { rerender } = render(<Opener />)
  const closed = vi.spyOn(open(), 'focus')
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
  expect(closed).toHaveBeenCalledWith({ preventScroll: false })

  const left = vi.spyOn(open(), 'focus')
  rerender(<Opener hasPanel={false} />)
  expect(left).toHaveBeenCalledWith({ preventScroll: true })
})

test('the close button closes the panel', () => {
  render(<Opener />)
  open()

  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))

  expect(screen.queryByRole('complementary', { name: 'Scheda' })).toBeNull()
})

function TitledByField() {
  const [title, setTitle] = useState('')
  return (
    <CmsPanel isOpen itemKey="hero" title={title} onClose={() => undefined}>
      <input
        aria-label="Titolo"
        value={title}
        onChange={(event) => {
          setTitle(event.target.value)
        }}
      />
    </CmsPanel>
  )
}

test('typing in the field that titles the panel keeps the focus there', () => {
  render(<TitledByField />)
  const input = screen.getByRole('textbox', { name: 'Titolo' })
  input.focus()

  for (const value of ['C', 'Ca', 'Cas', 'Casa']) {
    fireEvent.change(input, { target: { value } })
  }

  expect(screen.getByRole('heading', { name: 'Casa' })).toBeDefined()
  expect(document.activeElement).toBe(input)
})

function WithConfirm() {
  const [isOpen, setIsOpen] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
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
        itemKey="a"
        title="Scheda"
        onClose={() => {
          setIsOpen(false)
        }}
      >
        <button
          onClick={() => {
            setIsConfirming(true)
          }}
        >
          Elimina
        </button>
      </CmsPanel>
      {isConfirming && (
        <dialog open>
          <button
            onClick={() => {
              setIsConfirming(false)
            }}
          >
            Annulla
          </button>
        </dialog>
      )}
    </>
  )
}

test('after a cancelled confirmation Escape still returns to the opener', () => {
  render(<WithConfirm />)
  const opener = open()
  const remove = screen.getByRole('button', { name: 'Elimina' })
  fireEvent.click(remove)
  screen.getByRole('button', { name: 'Annulla' }).focus()
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  // What a dialog does on closing: the focus goes back where it was.
  remove.focus()

  fireEvent.keyDown(remove, { key: 'Escape' })

  expect(screen.queryByRole('complementary')).toBeNull()
  expect(document.activeElement).toBe(opener)
})

test('an Escape that a layer above takes leaves the panel open', () => {
  render(<Opener />)
  open()
  // A popover or a tooltip listens on the document, after the panel opened.
  const claim = (event: Event) => {
    event.preventDefault()
  }
  document.addEventListener('keydown', claim)

  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
  document.removeEventListener('keydown', claim)

  expect(screen.getByRole('complementary', { name: 'Scheda' })).toBeDefined()
})

test('a footer with nothing in it draws no foot', () => {
  const show = (footer?: false) =>
    render(
      <CmsPanel
        isOpen
        itemKey="a"
        title="Scheda"
        footer={footer}
        onClose={() => undefined}
      >
        Campi
      </CmsPanel>,
    ).container.innerHTML.replaceAll(/(id|for|aria-[a-z]+by)="[^"]*"/g, '')

  const without = show()
  cleanup()

  expect(show(false)).toBe(without)
})

/** A field that takes the focus as its section opens. */
function FocusedField() {
  return (
    <input
      aria-label="Titolo del problema"
      ref={(element) => {
        element?.focus()
      }}
    />
  )
}

function Sections() {
  const [itemKey, setItemKey] = useState('checks')
  return (
    <CmsPanel
      isOpen
      itemKey={itemKey}
      title={itemKey}
      onClose={() => undefined}
    >
      {itemKey === 'checks' ? (
        <button
          onClick={() => {
            setItemKey('problem')
          }}
        >
          Vai al campo
        </button>
      ) : (
        <FocusedField />
      )}
    </CmsPanel>
  )
}

test('a section that opens on one of its fields leaves the focus on that field', () => {
  render(<Sections />)

  fireEvent.click(screen.getByRole('button', { name: 'Vai al campo' }))

  expect(document.activeElement).toBe(
    screen.getByRole('textbox', { name: 'Titolo del problema' }),
  )
})
