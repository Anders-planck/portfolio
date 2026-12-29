import { describe, expect, it } from 'vitest'

import {
  areMilestoneContentInLimits,
  areMilestoneFieldsInLimits,
  isMilestoneKey,
  MILESTONE_LIMITS,
} from './milestone'

describe('areMilestoneFieldsInLimits', () => {
  const ongoing = {
    startedOn: { year: 2026, month: 3 },
    endedOn: null,
    faceNumber: 1 as const,
  }

  it('accepts an ongoing step and a finished one', () => {
    expect(areMilestoneFieldsInLimits(ongoing)).toBe(true)
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        startedOn: { year: 2020, month: null },
        endedOn: { year: 2025, month: null },
      }),
    ).toBe(true)
  })

  it('refuses years outside the dates ADR 0004 allows', () => {
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        startedOn: { year: 1989, month: null },
      }),
    ).toBe(false)
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        endedOn: { year: 2100, month: null },
      }),
    ).toBe(false)
  })

  it('refuses a month that is not 1 to 12', () => {
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        startedOn: { year: 2026, month: 13 },
      }),
    ).toBe(false)
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        startedOn: { year: 2026, month: 0 },
      }),
    ).toBe(false)
  })

  it('refuses a step that ends before it starts', () => {
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        startedOn: { year: 2026, month: 5 },
        endedOn: { year: 2026, month: 4 },
      }),
    ).toBe(false)
    expect(
      areMilestoneFieldsInLimits({
        ...ongoing,
        startedOn: { year: 2026, month: 5 },
        endedOn: { year: 2026, month: 5 },
      }),
    ).toBe(true)
  })

  it('reads a year without its month as the whole year, as a project does', () => {
    const startedOn = { year: 2025, month: 8 }

    expect(
      areMilestoneFieldsInLimits({
        startedOn,
        endedOn: { year: 2025, month: null },
      }),
    ).toBe(true)
    expect(
      areMilestoneFieldsInLimits({
        startedOn,
        endedOn: { year: 2024, month: null },
      }),
    ).toBe(false)
    expect(
      areMilestoneFieldsInLimits({
        startedOn,
        endedOn: { year: 2025, month: 7 },
      }),
    ).toBe(false)
  })
})

describe('areMilestoneContentInLimits', () => {
  it('refuses more bullets or tags than the page has room for', () => {
    const bullets = Array.from(
      { length: MILESTONE_LIMITS.bullets + 1 },
      () => 'x',
    )
    const tags = Array.from({ length: MILESTONE_LIMITS.tags + 1 }, () => 'x')
    expect(areMilestoneContentInLimits({ bullets })).toBe(false)
    expect(areMilestoneContentInLimits({ tags })).toBe(false)
    expect(areMilestoneContentInLimits({ bullets: ['x'], tags: ['x'] })).toBe(
      true,
    )
  })

  it('refuses a note over its length', () => {
    expect(
      areMilestoneContentInLimits({
        note: 'x'.repeat(MILESTONE_LIMITS.noteLength + 1),
      }),
    ).toBe(false)
  })
})

describe('isMilestoneKey', () => {
  it('takes an anchor in kebab case only', () => {
    expect(isMilestoneKey('a-cube')).toBe(true)
    expect(isMilestoneKey('tappa-0b1f')).toBe(true)
    expect(isMilestoneKey('A Cube')).toBe(false)
    expect(isMilestoneKey('')).toBe(false)
    expect(isMilestoneKey('competenze')).toBe(false)
  })
})
