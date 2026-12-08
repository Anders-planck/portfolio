import { appearanceValidator, DEFAULT_APPEARANCE } from '../appearance'

/**
 * Appearance collection: the site's theme and motion, one document
 * (`appearance/site`). It has no copy to translate, so its per-locale content
 * is empty: the same params serve every locale (ADR 0010).
 */

export const appearanceFieldsValidator = appearanceValidator

export const EMPTY_APPEARANCE_FIELDS = DEFAULT_APPEARANCE

/** The one appearance document of the site. */
export const SITE_APPEARANCE_KEY = 'site'
