import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

import { ACTIVITY_TABLES } from './model/activity/tables'
import { AI_TABLES } from './model/ai/tables'
import { storedAppearanceValidator } from './model/appearance'
import { localeValidator } from './model/content/locales'
import {
  storedMilestoneContentFieldsValidator,
  storedMilestoneFieldsValidator,
} from './model/content/milestone'
import {
  chapterContentFieldsValidator,
  chapterFieldsValidator,
} from './model/content/page'
import {
  profileFieldsValidator,
  storedProfileContentFieldsValidator,
} from './model/content/profile'
import {
  storedProjectContentFieldsValidator,
  storedProjectFieldsValidator,
} from './model/content/project'
import { releaseValidator } from './model/content/releases'
import { retiredAddressValidator } from './model/content/retiredaddresses'
import {
  sceneContentFieldsValidator,
  sceneFieldsValidator,
} from './model/content/scene'
import {
  siteSettingsContentFieldsValidator,
  storedSiteSettingsFieldsValidator,
} from './model/content/sitesettings'
import { collectionValidator } from './model/content/snapshot'
import { storedSnapshotValidator } from './model/content/storedsnapshot'
import { MEDIA_TABLES } from './model/media/tables'
import { METRICS_TABLES } from './model/metrics/tables'
import { NOTES_TABLES } from './model/notes/tables'
import { HISTORY_TABLES } from './model/publishing/tables'
import { RESERVED_TABLES } from './model/reserved/tables'
import { RULE_SETTINGS_TABLES } from './model/rules/settings'
import { TRANSLATION_TABLES } from './model/translations/tables'
import { TRASH_TABLES } from './model/trash/tables'
import { userFieldsValidator } from './model/users'

export default defineSchema({
  // Content store (ADR 0003). Drafts live in one table per collection; the
  // store owns versions, releases and the published pointers.

  /** Appearance draft: the theme and motion params (ADR 0010), one row. */
  appearance: defineTable({
    key: v.string(),
    ...storedAppearanceValidator.fields,
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /** Site settings draft: menu, locales, redirects; SEO per locale in the row. */
  siteSettings: defineTable({
    key: v.string(),
    ...storedSiteSettingsFieldsValidator.fields,
    content: v.array(
      siteSettingsContentFieldsValidator.extend({ locale: localeValidator }),
    ),
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /** Profile draft: shared fields. */
  profile: defineTable({
    key: v.string(),
    ...profileFieldsValidator.fields,
    /** Moves on every save (of shared fields or any locale). */
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /** Profile draft: one record per locale. */
  profileContent: defineTable({
    profileId: v.id('profile'),
    locale: localeValidator,
    ...storedProfileContentFieldsValidator.fields,
    updatedAt: v.number(),
  }).index('by_profile_and_locale', ['profileId', 'locale']),

  /** Page draft (an immersive page): its revision; chapters hang off it. */
  pages: defineTable({
    key: v.string(),
    /** Moves on every save (of the chapter list or any chapter's copy). */
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /** Page draft: one row per chapter, in page order. */
  chapters: defineTable({
    pageId: v.id('pages'),
    order: v.number(),
    ...chapterFieldsValidator.fields,
    updatedAt: v.number(),
  }).index('by_page_and_order', ['pageId', 'order']),

  /** Page draft: one chapter's copy in one locale. */
  chapterContent: defineTable({
    chapterId: v.id('chapters'),
    locale: localeValidator,
    ...chapterContentFieldsValidator.omit('chapterKey').fields,
    updatedAt: v.number(),
  }).index('by_chapter_and_locale', ['chapterId', 'locale']),

  // Scene, project and milestone drafts keep their (small) per-locale
  // content in the document row.

  /** Scene draft (the Block of an immersive page). */
  scenes: defineTable({
    key: v.string(),
    ...sceneFieldsValidator.fields,
    content: v.array(
      sceneContentFieldsValidator.extend({ locale: localeValidator }),
    ),
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /** Project draft: the part Home's slabs and faces need (ticket 09 grows it). */
  projects: defineTable({
    key: v.string(),
    ...storedProjectFieldsValidator.fields,
    content: v.array(
      storedProjectContentFieldsValidator.extend({ locale: localeValidator }),
    ),
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /** Milestone draft: the part the Home timeline needs (ticket 10 grows it). */
  milestones: defineTable({
    key: v.string(),
    ...storedMilestoneFieldsValidator.fields,
    content: v.array(
      storedMilestoneContentFieldsValidator.extend({ locale: localeValidator }),
    ),
    revision: v.number(),
    updatedAt: v.number(),
  }).index('by_key', ['key']),

  /**
   * Immutable snapshot of one document (all locales), written by publish.
   * Ordered by `createdAt`: the initial version a migration adds is older
   * than the versions written before it.
   */
  versions: defineTable({
    collection: collectionValidator,
    key: v.string(),
    snapshot: storedSnapshotValidator,
    createdAt: v.number(),
    /** The document as it was before its first publish (S-D9). */
    isInitial: v.optional(v.boolean()),
  }).index('by_collection_and_key_and_created_at', [
    'collection',
    'key',
    'createdAt',
  ]),

  /** Versions made live together by one publish (or a rollback). */
  releases: defineTable(releaseValidator)
    .index('by_request_id', ['requestId'])
    .index('by_status', ['status'])
    .index('by_status_and_published_at', ['status', 'publishedAt']),

  /** What the public site reads: the live version of each document. */
  publishedPointers: defineTable({
    collection: collectionValidator,
    key: v.string(),
    versionId: v.id('versions'),
    releaseId: v.id('releases'),
  }).index('by_collection_and_key', ['collection', 'key']),

  /** Addresses a project or note stopped answering at (301 to the current one). */
  retiredAddresses: defineTable(retiredAddressValidator).index('by_address', [
    'collection',
    'locale',
    'slug',
  ]),

  // CMS users (ADR 0005). Their sessions live in the Convex Auth component.
  users: defineTable(userFieldsValidator).index('by_github_id', ['githubId']),

  // Metrics (ADR 0004): every number on the site, with its source and readings.
  ...METRICS_TABLES,

  // Media on R2: uploads, their alt text per locale (story 41).
  ...MEDIA_TABLES,

  // Notes (ticket 11): the note drafts of the content store's `note` collection.
  ...NOTES_TABLES,

  // Reserved terms, hashed and never readable back (ADR 0009).
  ...RESERVED_TABLES,

  // The owner's choices for the configurable publish checks (Regole).
  ...RULE_SETTINGS_TABLES,

  // Pubblica's companions: the activity log and the trash of deleted drafts.
  ...ACTIVITY_TABLES,
  ...HISTORY_TABLES,
  ...TRASH_TABLES,
  // Translation marks and the glossary (ticket 13).
  ...TRANSLATION_TABLES,

  // The AI assistant's suggestions (ticket 14, ADR 0006).
  ...AI_TABLES,
})
