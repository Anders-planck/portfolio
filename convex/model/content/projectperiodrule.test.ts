import { expect, test } from 'vitest'

import { createProject, createScene } from '../home/home.fixture'
import { projectPeriodRule } from './projectperiodrule'

function createProjectWithPeriod(
  startedOn: { year: number; month: number | null },
  endedOn: { year: number; month: number | null } | null,
) {
  const project = createProject('mtls', 1)
  return { ...project, fields: { ...project.fields, startedOn, endedOn } }
}

test('an end before the start blocks, on the end year every locale shares', () => {
  const project = createProjectWithPeriod(
    { year: 2025, month: 8 },
    { year: 2019, month: 10 },
  )

  expect(projectPeriodRule(project)).toEqual([
    {
      rule: 'project-period',
      severity: 'block',
      field: 'endedOn.year',
      locale: null,
      message: 'A project cannot end before it starts',
    },
  ])
})

test('an earlier month of the same year blocks too', () => {
  const project = createProjectWithPeriod(
    { year: 2025, month: 8 },
    { year: 2025, month: 3 },
  )

  expect(projectPeriodRule(project)).toMatchObject([{ rule: 'project-period' }])
})

test('a period in order, a year without its month, or one going on passes', () => {
  expect(
    projectPeriodRule(
      createProjectWithPeriod(
        { year: 2025, month: 8 },
        { year: 2025, month: 8 },
      ),
    ),
  ).toEqual([])
  expect(
    projectPeriodRule(
      createProjectWithPeriod(
        { year: 2025, month: 8 },
        { year: 2025, month: null },
      ),
    ),
  ).toEqual([])
  expect(
    projectPeriodRule(createProjectWithPeriod({ year: 2025, month: 8 }, null)),
  ).toEqual([])
  expect(projectPeriodRule(createScene())).toEqual([])
})
