/* eslint-disable boundaries/dependencies -- Like `field-name-coverage`: the
   names come from the backend's own list, never one copied by hand. */
import { expect, test } from 'vitest'

import { RULE_NAMES } from '../../../convex/model/rules/names'
import { CMS_MESSAGES } from './cms-messages'

test('every rule that can stop or warn a publish has its Italian words', () => {
  // The finding types take their names from this list: a rule cannot report
  // one that is not in it.
  const unworded = RULE_NAMES.filter(
    (rule) => !Object.hasOwn(CMS_MESSAGES.checks.findings, rule),
  )

  expect(unworded).toEqual([])
})
