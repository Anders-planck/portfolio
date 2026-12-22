// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ProjectColorToken } from '../../entities/project/project-color'
import { ProjectColorCells } from './project-color-cells'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderCells(token: ProjectColorToken) {
  render(
    <table>
      <tbody>
        <tr>
          <ProjectColorCells token={token} />
        </tr>
      </tbody>
    </table>,
  )
}

function stubColors(color: string, backgroundColor: string) {
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({
    color,
    backgroundColor,
  } as CSSStyleDeclaration)
}

test('text that keeps the AA contrast on the colour reads "contrasto ok"', () => {
  stubColors('rgb(0, 0, 0)', 'rgb(255, 255, 255)')
  renderCells('blue')

  expect(screen.getByText('contrasto ok')).toBeDefined()
})

test('text under the AA contrast says so', () => {
  stubColors('rgb(200, 200, 200)', 'rgb(255, 255, 255)')
  renderCells('yellow')

  expect(screen.getByText('contrasto basso')).toBeDefined()
})

test('without a reading nothing is claimed', () => {
  stubColors('', '')
  renderCells('surface')

  expect(screen.queryByText(/contrasto/)).toBeNull()
})
