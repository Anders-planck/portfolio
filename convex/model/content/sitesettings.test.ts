import { expect, test } from 'vitest'

import {
  EMPTY_SITE_SETTINGS_FIELDS,
  isSiteSettingsContentInLimits,
  SITE_SETTINGS_LIMITS,
  type SiteSettingsFields,
  toSiteSettingsFields,
} from './sitesettings'

test('settings stored before the indexing switches read with them on', () => {
  const old = Object.fromEntries(
    Object.entries(EMPTY_SITE_SETTINGS_FIELDS).filter(
      ([name]) => name !== 'isSitemapEnabled' && name !== 'isPersonDataEnabled',
    ),
  ) as Omit<SiteSettingsFields, 'isSitemapEnabled' | 'isPersonDataEnabled'>
  expect(toSiteSettingsFields(old)).toEqual(EMPTY_SITE_SETTINGS_FIELDS)
  expect(
    toSiteSettingsFields({ ...old, isSitemapEnabled: false }),
  ).toMatchObject({ isSitemapEnabled: false, isPersonDataEnabled: true })
})

test('a menu label past its cap is refused', () => {
  const content = (projects: string) => ({
    labels: { projects, notes: '', careerPath: '', cv: '' },
  })
  const longest = 'a'.repeat(SITE_SETTINGS_LIMITS.menuLabel)
  expect(isSiteSettingsContentInLimits(content(longest))).toBe(true)
  expect(isSiteSettingsContentInLimits(content(`${longest}a`))).toBe(false)
})
