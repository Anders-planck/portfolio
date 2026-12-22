// @vitest-environment happy-dom
import { renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { useOldProjectsAnchor } from './use-old-projects-anchor'

const navigate = vi.fn(() => Promise.resolve())
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))

afterEach(() => {
  navigate.mockClear()
  window.location.hash = ''
})

test('the old projects anchor goes to Lavori in the page’s language', () => {
  window.location.hash = '#projects'
  renderHook(() => {
    useOldProjectsAnchor('en')
  })
  expect(navigate).toHaveBeenCalledWith({ to: '/en/lavori', replace: true })
})

test('a chapter anchor stays on Home', () => {
  window.location.hash = '#lavori'
  renderHook(() => {
    useOldProjectsAnchor('it')
  })
  expect(navigate).not.toHaveBeenCalled()
})
