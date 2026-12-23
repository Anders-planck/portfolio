// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsPartsMarks } from './cms-parts-marks'

afterEach(cleanup)

test('every state of the box and the radio is drawn', () => {
  render(<CmsPartsMarks />)

  expect(screen.getAllByRole('checkbox')).toHaveLength(3)
  expect(screen.getAllByRole('radio')).toHaveLength(4)
})
