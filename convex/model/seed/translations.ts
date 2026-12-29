import type { MutationCtx } from '../../_generated/server'
import { type DraftEdit, saveDraftEdit } from '../content/drafts'
import { type Locale, LOCALES } from '../content/locales'
import { type NoteDraftEdit, saveNoteDraftEdit } from '../notes/drafts'
import { SEED_DE } from './de'
import { SEED_EN } from './en'
import { SEED_FR } from './fr'
import type { SeedLocale } from './seedlocale'

/**
 * The seed in the languages the site launches in besides Italian (owner's
 * decision: everything translated before launch). Each file holds one
 * language; Italian stays the source in each document's own seed. No marks
 * are written, so the CMS shows every translation as to review (ADR 0006).
 */

type TranslatedLocale = Exclude<Locale, 'it'>

const SEED_LOCALES: Readonly<Record<TranslatedLocale, SeedLocale>> = {
  en: SEED_EN,
  fr: SEED_FR,
  de: SEED_DE,
}

const TRANSLATED_LOCALES = LOCALES.filter(
  (locale): locale is TranslatedLocale => locale !== 'it',
)

function requireTranslation<T>(
  content: T | undefined,
  edit: { key: string },
): T {
  if (content === undefined) {
    throw new Error(`The seed has no translation for ${edit.key}`)
  }
  return content
}

/** A seed edit with its copy in `locale`; throws when the seed has none. */
function toTranslatedEdit(
  edit: DraftEdit,
  locale: TranslatedLocale,
): DraftEdit {
  const seed = SEED_LOCALES[locale]
  switch (edit.collection) {
    case 'profile':
      return { ...edit, localeEdit: { locale, content: seed.profile } }
    case 'page':
      return { ...edit, localeEdit: { locale, content: seed.page } }
    case 'scene':
      return { ...edit, localeEdit: { locale, content: seed.scene } }
    case 'milestone': {
      const content = requireTranslation(seed.milestones[edit.key], edit)
      return { ...edit, localeEdit: { locale, content } }
    }
    case 'project': {
      const content = requireTranslation(seed.projects[edit.key], edit)
      return { ...edit, localeEdit: { locale, content } }
    }
    case 'appearance':
    case 'siteSettings':
      throw new Error(`The seed does not translate ${edit.collection}`)
  }
}

/**
 * Saves a seed document in Italian, then in every translated locale, one
 * save after the other (each moves the draft's revision). Returns the last
 * revision, the one to publish.
 */
export async function saveSeedDraftEdit(
  ctx: MutationCtx,
  edit: DraftEdit,
  now: number,
): Promise<{ revision: number }> {
  let saved = await saveDraftEdit(ctx, edit, now)
  for (const locale of TRANSLATED_LOCALES) {
    saved = await saveDraftEdit(ctx, toTranslatedEdit(edit, locale), now)
  }
  return saved
}

/** `saveSeedDraftEdit` for the seed note. */
export async function saveSeedNoteDraftEdit(
  ctx: MutationCtx,
  edit: NoteDraftEdit,
  now: number,
): Promise<{ revision: number }> {
  let saved = await saveNoteDraftEdit(ctx, edit, now)
  for (const locale of TRANSLATED_LOCALES) {
    const content = SEED_LOCALES[locale].note
    saved = await saveNoteDraftEdit(
      ctx,
      { ...edit, localeEdit: { locale, content } },
      now,
    )
  }
  return saved
}
