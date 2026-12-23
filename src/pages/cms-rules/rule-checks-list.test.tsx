// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { RuleChecksList } from './rule-checks-list'
import { RULES_OVERVIEW } from './rules.fixture'

afterEach(cleanup)

function renderList() {
  const onChooseRuleSetting = vi.fn(() => Promise.resolve())
  render(
    <RuleChecksList
      checks={RULES_OVERVIEW.checks}
      onChooseRuleSetting={onChooseRuleSetting}
    />,
  )
  return onChooseRuleSetting
}

test('always-on checks are text, configurable ones are controls', () => {
  renderList()

  expect(screen.getAllByText('Blocca · sempre attivo')).toHaveLength(3)
  expect(screen.getAllByRole('switch')).toHaveLength(5)
  expect(
    screen.queryByRole('switch', { name: 'Attivo: Nessun termine riservato' }),
  ).toBeNull()
  expect(
    screen.queryByRole('switch', { name: 'Attivo: Ogni numero ha una fonte' }),
  ).toBeNull()
})

test('turning a check on saves it with its severity', () => {
  const onChooseRuleSetting = renderList()

  fireEvent.click(
    screen.getByRole('switch', { name: 'Attivo: Immagini troppo pesanti' }),
  )

  expect(onChooseRuleSetting).toHaveBeenCalledWith({
    key: 'image-weight',
    isEnabled: true,
    severity: 'warn',
  })
})
