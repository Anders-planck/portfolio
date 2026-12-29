import { expect, test } from 'vitest'

import { DEFAULT_APPEARANCE } from '../appearance'
import { EMPTY_NOTE_FIELDS } from '../notes/fields'
import { toInitialSnapshot } from './initialsnapshot'
import { EMPTY_PAGE_FIELDS } from './page'
import { EMPTY_PROJECT_FIELDS } from './project'
import { toRuleContext } from './rulecontext.fixture'
import { PUBLISH_RULES, runPublishRules } from './rules'
import { EMPTY_SITE_SETTINGS_FIELDS } from './sitesettings'
import { collectionValidator } from './snapshot'

test('every collection starts from its editor’s empty fields, with no copy', () => {
  const snapshots = collectionValidator.members.map(({ value: collection }) =>
    toInitialSnapshot({ collection, key: 'one' }),
  )

  expect(
    snapshots.map(({ collection, key, content }) => ({
      collection,
      key,
      content,
    })),
  ).toEqual(
    collectionValidator.members.map(({ value: collection }) => ({
      collection,
      key: 'one',
      content: [],
    })),
  )
  expect(
    Object.fromEntries(
      snapshots.map(({ collection, fields }) => [collection, fields]),
    ),
  ).toMatchObject({
    note: EMPTY_NOTE_FIELDS,
    page: EMPTY_PAGE_FIELDS,
    project: EMPTY_PROJECT_FIELDS,
  })
})

// The restore dialog promises an empty draft «non puoi pubblicarla finché non
// la riscrivi» (cms-publishing-messages.ts): a new collection must keep it.
test('every initial version but the appearance’s and the site settings’ is blocked', () => {
  const blocked = collectionValidator.members
    .map(({ value: collection }) => collection)
    .filter((collection) =>
      runPublishRules(
        [toInitialSnapshot({ collection, key: 'one' })],
        PUBLISH_RULES,
        toRuleContext(),
      ).some(({ severity }) => severity === 'block'),
    )

  expect(blocked).toEqual(
    collectionValidator.members
      .map(({ value: collection }) => collection)
      .filter(
        (collection) =>
          collection !== 'appearance' && collection !== 'siteSettings',
      ),
  )
})

test('the appearance and the site settings start from what the site shows unpublished', () => {
  expect(
    toInitialSnapshot({ collection: 'appearance', key: 'site' }).fields,
  ).toEqual(DEFAULT_APPEARANCE)
  expect(
    toInitialSnapshot({ collection: 'siteSettings', key: 'site' }).fields,
  ).toEqual(EMPTY_SITE_SETTINGS_FIELDS)
})
