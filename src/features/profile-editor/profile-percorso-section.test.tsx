// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ProfilePercorsoSection } from './profile-percorso-section'

afterEach(cleanup)

const CONTENT = {
  percorsoTitle: 'Da Ferrara.',
  percorsoLead: 'Un passo alla volta.',
  percorsoOpeningIndexLabel: '',
  percorsoClosingIndexLabel: '',
  stats: [{ label: 'Lauree', value: 'Ferrara' }],
}

function renderSection() {
  const onContentChange = vi.fn()
  render(
    <ProfilePercorsoSection
      content={CONTENT}
      maxStats={6}
      metricDisplays={{}}
      onContentChange={onContentChange}
    />,
  )
  return onContentChange
}

test('the heading and lead of Percorso are edited as locale copy', () => {
  const onContentChange = renderSection()

  fireEvent.change(screen.getByLabelText('Titolo di Percorso'), {
    target: { value: 'Da Ferrara, avanti.' },
  })
  expect(onContentChange).toHaveBeenLastCalledWith({
    percorsoTitle: 'Da Ferrara, avanti.',
  })

  fireEvent.change(screen.getByLabelText('Introduzione di Percorso'), {
    target: { value: 'Nuova.' },
  })
  expect(onContentChange).toHaveBeenLastCalledWith({ percorsoLead: 'Nuova.' })
})

test('adding a stat hands back the whole list as the content edit', () => {
  const onContentChange = renderSection()

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi numero' }))

  expect(onContentChange).toHaveBeenLastCalledWith({
    stats: [...CONTENT.stats, { label: '', value: '' }],
  })
})

test('the hint of an index name is read with its field', () => {
  renderSection()

  const hinted = screen
    .getByLabelText('Titolo di Percorso')
    .ownerDocument.querySelectorAll('input[aria-describedby]')

  expect(hinted).toHaveLength(2)
  for (const input of hinted) {
    const ids = input.getAttribute('aria-describedby') ?? ''
    expect(
      ids.split(' ').map((id) => document.getElementById(id)),
    ).not.toContain(null)
  }
})
