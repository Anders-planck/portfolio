import { CMS_HOME_MESSAGES } from './cms-home-messages'
import { CMS_MESSAGES } from './cms-messages'
import { CMS_PROJECT_MESSAGES } from './cms-project-messages'
import { CMS_PUBLISHING_MESSAGES } from './cms-publishing-messages'
import {
  CMS_MOTION_MESSAGES,
  CMS_SITE_SETTINGS_MESSAGES,
  CMS_THEME_MESSAGES,
} from './cms-site-messages'

const { scene, pages } = CMS_HOME_MESSAGES
const { colors, kinds, stages, list } = CMS_PROJECT_MESSAGES
const { diff } = CMS_PUBLISHING_MESSAGES

const YES_NO = { true: diff.yes, false: diff.no }

/**
 * The names of the choices a field takes, by field path with every position
 * as `0`: field and value together, so a free text is never translated.
 */
const VALUE_NAMES: Record<string, Record<string, string>> = {
  topic: CMS_MESSAGES.notes.topics,
  kind: kinds,
  stage: stages,
  visibility: { public: diff.public, reserved: list.reserved },
  colorToken: colors,
  tagColorToken: colors,
  lastStepColorToken: colors,
  'chapters.0.source': { ...pages.sources, projects: list.title },
  size: scene.sizes,
  perspective: scene.perspectives,
  tiltDeg: Object.fromEntries(
    [0, 7, 14, 21, 28].map((degrees) => [
      String(degrees),
      scene.tiltStep(String(degrees)),
    ]),
  ),
  'chapterMotion.0.arrangement': scene.arrangements,
  'chapterMotion.0.turnEasing': scene.easings,
  'theme.mode': CMS_THEME_MESSAGES.modes,
  'motion.character': CMS_MOTION_MESSAGES.characters,
  'menu.0.section': CMS_SITE_SETTINGS_MESSAGES.menuItem,
  ...Object.fromEntries(
    [
      'isAvailable',
      'chapters.0.isVisible',
      'drag.isEnabled',
      'pointerFollow.isEnabled',
      'isHidden',
      'architecture.0.isEmphasis',
      'motion.cursor.isEnabled',
      'motion.entries.titleLines',
      'motion.entries.staggeredLists',
      'motion.entries.readingBar',
      'motion.entries.tocFollowsScroll',
      'menu.0.isVisible',
      'isCvButtonVisible',
      'locales.en',
      'locales.fr',
      'locales.de',
      'keepsPageOnLanguageSwitch',
      'isSitemapEnabled',
      'isPersonDataEnabled',
    ].map((path) => [path, YES_NO]),
  ),
}

/** The name of a choice, or null when the value is not one (pure). */
export function findValueName(field: string, value: string): string | null {
  const names = VALUE_NAMES[field.replace(/\.\d+(?=\.|$)/g, '.0')]
  return names !== undefined && Object.hasOwn(names, value)
    ? (names[value] ?? null)
    : null
}

/** How the owner reads the value of a field: its name, or the value itself. */
export function toValueLabel(field: string, value: string): string {
  return findValueName(field, value) ?? value
}
