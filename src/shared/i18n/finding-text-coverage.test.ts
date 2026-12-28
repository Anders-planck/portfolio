/* eslint-disable boundaries/dependencies -- Like `field-name-coverage`: the
   names come from the backend's own list, never one copied by hand. */
import { expect, test } from 'vitest'

import { RULE_NAMES } from '../../../convex/model/rules/names'
import { CMS_FINDING_LINES } from './cms-finding-messages'
import { CMS_MESSAGES } from './cms-messages'

test('every rule that can stop or warn a publish has its Italian words', () => {
  // The finding types take their names from this list: a rule cannot report
  // one that is not in it.
  const unworded = RULE_NAMES.filter(
    (rule) => !Object.hasOwn(CMS_MESSAGES.checks.findings, rule),
  )

  expect(unworded).toEqual([])
})

test('every rule read on a line of its own is a whole sentence', () => {
  // Words written to have their place after them («Manca il testo · …») have
  // a line of their own here, with its full stop.
  const unfinished = RULE_NAMES.filter(
    (rule) =>
      !(CMS_FINDING_LINES[rule] ?? CMS_MESSAGES.checks.findings[rule]).endsWith(
        '.',
      ),
  )

  expect(unfinished).toEqual([])
})
