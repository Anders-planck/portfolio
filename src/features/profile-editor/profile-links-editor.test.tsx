// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { HeldTexts } from '../../entities/draft/held-texts'
import { ProfileLinksEditor } from './profile-links-editor'

afterEach(cleanup)

const GITHUB = { label: 'GitHub', href: 'https://github.com/Anders-planck' }
const LINKEDIN = { label: 'LinkedIn', href: 'https://linkedin.com/in/anders' }

function renderLinks(links = [GITHUB, LINKEDIN]) {
  const onChange = vi.fn()
  render(<ProfileLinksEditor links={links} onChange={onChange} />)
  return onChange
}

describe('ProfileLinksEditor', () => {
  test('editing a row hands back the list with that row changed', () => {
    const onChange = renderLinks()

    const [firstLabel] = screen.getAllByLabelText('Etichetta')
    if (firstLabel === undefined) {
      throw new Error('no label input')
    }
    fireEvent.change(firstLabel, { target: { value: 'Codice' } })

    expect(onChange).toHaveBeenCalledWith([
      { ...GITHUB, label: 'Codice' },
      LINKEDIN,
    ])
  })

  test('rows move by button, so reordering works from the keyboard', () => {
    const onChange = renderLinks()

    fireEvent.click(screen.getByRole('button', { name: 'Sposta giù GitHub' }))
    expect(onChange).toHaveBeenLastCalledWith([LINKEDIN, GITHUB])

    fireEvent.click(screen.getByRole('button', { name: 'Sposta su LinkedIn' }))
    expect(onChange).toHaveBeenLastCalledWith([LINKEDIN, GITHUB])
  })

  test('the first row cannot move up nor the last move down', () => {
    renderLinks()

    const isDisabled = (name: string) =>
      screen.getByRole('button', { name }).getAttribute('aria-disabled')
    expect(isDisabled('Sposta su GitHub')).toBe('true')
    expect(isDisabled('Sposta giù LinkedIn')).toBe('true')
  })

  test('links are added empty and removed by name', () => {
    const onChange = renderLinks()

    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi link' }))
    expect(onChange).toHaveBeenLastCalledWith([
      GITHUB,
      LINKEDIN,
      { label: '', href: '' },
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Rimuovi GitHub' }))
    expect(onChange).toHaveBeenLastCalledWith([LINKEDIN])
  })

  test('an address that cannot be opened stays, marked, and is never saved', () => {
    const onChange = renderLinks()

    const href = screen.getByLabelText('Indirizzo del link 1')
    fireEvent.change(href, { target: { value: 'javascript:alert(1)' } })

    expect((href as HTMLInputElement).value).toBe('javascript:alert(1)')
    expect(href.getAttribute('aria-invalid')).toBe('true')
    expect(
      screen.getAllByText(
        'Un indirizzo non si può aprire: usa https://, mailto: o un /percorso del sito.',
      ),
    ).not.toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(href, { target: { value: 'https://github.com/a' } })
    expect(onChange).toHaveBeenLastCalledWith([
      { ...GITHUB, href: 'https://github.com/a' },
      LINKEDIN,
    ])
  })

  test('no links says so', () => {
    renderLinks([])

    expect(screen.getByText('Nessun link.')).toBeDefined()
  })

  test('a moved row takes its refused address with it', () => {
    function Harness() {
      const [links, setLinks] = useState([GITHUB, LINKEDIN])
      return (
        <HeldTexts scope="shared">
          <ProfileLinksEditor links={links} onChange={setLinks} />
        </HeldTexts>
      )
    }
    render(<Harness />)
    fireEvent.change(screen.getByLabelText('Indirizzo del link 1'), {
      target: { value: '//x' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Sposta giù GitHub' }))

    const value = (label: string) =>
      screen.getByLabelText<HTMLInputElement>(label).value
    expect(value('Indirizzo del link 1')).toBe(LINKEDIN.href)
    expect(value('Indirizzo del link 2')).toBe('//x')
  })
})
