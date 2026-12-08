import { expect, test } from 'vitest'

import {
  createPercorsoMilestone,
  READY_PERCORSO,
} from '../../entities/percorso/percorso.fixture'
import { toBlockFacesFromPercorso } from './to-block-faces-from-percorso'

test('each face wears the step mapped to it: its short name and its start year', () => {
  const faces = toBlockFacesFromPercorso(READY_PERCORSO.milestones, 'n/d')

  expect(faces[0]).toMatchObject({
    label: 'Faccia madisoft',
    detail: '2026',
    colorToken: 'surface',
  })
  expect(faces[2]).toMatchObject({
    label: 'Faccia unife',
    detail: '2020',
    colorToken: 'accent',
  })
})

test('a face no step is mapped to stays blank, and two steps on one face show the older', () => {
  const faces = toBlockFacesFromPercorso(
    [
      createPercorsoMilestone('older', 2, 2020),
      createPercorsoMilestone('newer', 2, 2024),
    ],
    'n/d',
  )

  expect(faces[0]).toMatchObject({ label: '', detail: '' })
  expect(faces[1].label).toBe('Faccia older')
  expect(faces).toHaveLength(4)
})
