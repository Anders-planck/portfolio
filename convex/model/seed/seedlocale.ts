import type { DraftEdit } from '../content/drafts'
import type { NoteDraftEdit } from '../notes/drafts'

type ContentOf<C extends DraftEdit['collection']> =
  Extract<DraftEdit, { collection: C }> extends {
    localeEdit?: { content: infer Content }
  }
    ? Content
    : never

/** The seed's copy in one language: every document the seed publishes. */
export interface SeedLocale {
  profile: ContentOf<'profile'>
  page: ContentOf<'page'>
  scene: ContentOf<'scene'>
  milestones: Readonly<Record<string, ContentOf<'milestone'>>>
  projects: Readonly<Record<string, ContentOf<'project'>>>
  note: NonNullable<NoteDraftEdit['localeEdit']>['content']
}
