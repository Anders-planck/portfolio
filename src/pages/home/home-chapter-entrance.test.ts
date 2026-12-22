import { expect, test } from 'vitest'

import { toEntryDelayClass } from './home-chapter-entrance'

test('each entry comes a beat after the one before, the timeline slower', () => {
  expect(toEntryDelayClass('points', 1)).toBe('entrance-delay-270')
  expect(toEntryDelayClass('milestones', 1)).toBe('entrance-delay-290')
})

test('entries past the last beat keep the last delay', () => {
  expect(toEntryDelayClass('points', 40)).toBe('entrance-delay-540')
  expect(toEntryDelayClass('milestones', 4)).toBe('entrance-delay-620')
})
