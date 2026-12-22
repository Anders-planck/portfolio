import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'

/**
 * The theme colour pair a project wears on its slab and on a Block face that
 * stands for it (`projects.colorToken`, the one place it lives).
 */
export type ProjectColorToken = FunctionReturnType<
  typeof api.projects.listChoices
>[number]['colorToken']

/** Background and text of each project colour, from the theme's tokens. */
export const PROJECT_COLOR_CLASSES: Record<ProjectColorToken, string> = {
  surface: 'bg-surface text-primary',
  accent: 'bg-accent-bg text-on-accent',
  blue: 'bg-blue-subtle text-blue-vivid',
  teal: 'bg-teal-subtle text-teal-vivid',
  orange: 'bg-orange-subtle text-orange-vivid',
  yellow: 'bg-yellow-subtle text-yellow-vivid',
  purple: 'bg-purple-subtle text-purple-vivid',
  gray: 'bg-gray-subtle text-primary',
}

/** The same, with the neutral pair a tag may wear on a project page. */
export const PROJECT_TINT_CLASSES: Record<
  ProjectColorToken | 'neutral',
  string
> = { ...PROJECT_COLOR_CLASSES, neutral: 'bg-neutral text-primary' }
