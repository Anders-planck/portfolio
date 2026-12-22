import { test } from './cms-test'
import { setTestReadings } from './test-readings'

/**
 * Runs after the project pages' comparison and before every other spec: they
 * expect the automated figures unread, as on a fresh backend.
 */
test('the readings of the comparison are taken back', ({
  testSignInSecret,
}) => {
  setTestReadings(testSignInSecret, false)
})
