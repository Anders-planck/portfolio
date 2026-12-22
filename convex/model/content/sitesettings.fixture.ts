import {
  EMPTY_SEO_ENTRY,
  EMPTY_SITE_SETTINGS_FIELDS,
  type SeoEntry,
  type SeoPage,
  type SiteSettingsContentFields,
  type SiteSettingsFields,
} from './sitesettings'
import type { SnapshotOf } from './snapshot'

type SeoOfLocale = Partial<Record<SeoPage, Partial<SeoEntry>>> & {
  labels?: SiteSettingsContentFields['labels']
}
type SeoByLocale = Partial<Record<'it' | 'en' | 'fr' | 'de', SeoOfLocale>>

function toRecord(locale: 'it' | 'en' | 'fr' | 'de', entries: SeoOfLocale) {
  return {
    locale,
    ...(entries.labels && { labels: entries.labels }),
    seo: {
      home: { ...EMPTY_SEO_ENTRY, ...entries.home },
      projects: { ...EMPTY_SEO_ENTRY, ...entries.projects },
      careerPath: { ...EMPTY_SEO_ENTRY, ...entries.careerPath },
      notes: { ...EMPTY_SEO_ENTRY, ...entries.notes },
      project: { ...EMPTY_SEO_ENTRY, ...entries.project },
      note: { ...EMPTY_SEO_ENTRY, ...entries.note },
      notFound: { ...EMPTY_SEO_ENTRY, ...entries.notFound },
    },
  }
}

/** A site settings snapshot with `fields` and the SEO entries given per locale. */
export function toSiteSettingsSnapshot(
  fields: Partial<SiteSettingsFields> = {},
  seo: SeoByLocale = {},
): SnapshotOf<'siteSettings'> {
  return {
    collection: 'siteSettings',
    key: 'site',
    fields: { ...EMPTY_SITE_SETTINGS_FIELDS, ...fields },
    content: [
      ...(seo.it === undefined ? [] : [toRecord('it', seo.it)]),
      ...(seo.en === undefined ? [] : [toRecord('en', seo.en)]),
      ...(seo.fr === undefined ? [] : [toRecord('fr', seo.fr)]),
      ...(seo.de === undefined ? [] : [toRecord('de', seo.de)]),
    ],
  }
}
