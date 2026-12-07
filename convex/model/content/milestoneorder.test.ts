import { describe, expect, it } from 'vitest'

import { createMilestone } from '../home/home.fixture'
import { sortMilestonesChronologically } from './milestoneorder'

const keysOf = (milestones: ReturnType<typeof createMilestone>[]) =>
  sortMilestonesChronologically(milestones).map(({ key }) => key)

describe('sortMilestonesChronologically', () => {
  it('puts the oldest step first', () => {
    expect(
      keysOf([
        createMilestone('later', { year: 2026, month: 4 }),
        createMilestone('first', { year: 2020, month: null }),
        createMilestone('middle', { year: 2023, month: 1 }),
      ]),
    ).toEqual(['first', 'middle', 'later'])
  })

  it('counts a step dated by its year only from January', () => {
    expect(
      keysOf([
        createMilestone('march', { year: 2026, month: 3 }),
        createMilestone('year', { year: 2026, month: null }),
      ]),
    ).toEqual(['year', 'march'])
  })

  it('breaks a tie by key, so the order never changes between reads', () => {
    expect(
      keysOf([
        createMilestone('b-same', { year: 2023, month: 1 }),
        createMilestone('a-same', { year: 2023, month: 1 }),
      ]),
    ).toEqual(['a-same', 'b-same'])
  })

  it('leaves the list it was given as it was', () => {
    const milestones = [
      createMilestone('later', { year: 2026, month: 4 }),
      createMilestone('first', { year: 2020, month: null }),
    ]
    sortMilestonesChronologically(milestones)
    expect(milestones.map(({ key }) => key)).toEqual(['later', 'first'])
  })
})
