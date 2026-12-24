// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SourceKindFields } from './source-kind-fields'
import type { NewSourceForm } from './to-metric-definition-from-form'

afterEach(cleanup)

const FORM: NewSourceForm = {
  key: '',
  label: '',
  unit: '',
  kind: 'github-search',
  packageName: '',
  repos: '',
  login: '',
  needsToken: false,
  showsTotal: false,
  isLowerBound: false,
  query: '',
  cadence: 'daily',
}

test('a search asks for its text and whether it uses the token', () => {
  const onEdit = vi.fn()
  render(<SourceKindFields form={FORM} onEdit={onEdit} />)

  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'is:pr' },
  })
  fireEvent.click(screen.getByRole('checkbox'))

  expect(onEdit).toHaveBeenCalledWith({ query: 'is:pr' })
  expect(onEdit).toHaveBeenCalledWith({ needsToken: true })
})
