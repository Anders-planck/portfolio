import type { ProjectFields } from './project-draft'

/** The values each project choice offers, in the order the editor lists them. */
export const PROJECT_KINDS = [
  'work',
  'client',
  'open-source',
  'personal',
  'prototype',
] as const satisfies readonly ProjectFields['kind'][]

/** The most items a project's lists hold (stats, architecture steps, limits);
 * mirrors the draft save's limit in the backend. */
export const MAX_PROJECT_LIST_ITEMS = 8

export const PROJECT_STAGES = [
  'production',
  'development',
  'design',
] as const satisfies readonly ProjectFields['stage'][]

export const PROJECT_COLOR_TOKENS = [
  'surface',
  'accent',
  'blue',
  'teal',
  'orange',
  'yellow',
  'purple',
  'gray',
] as const satisfies readonly ProjectFields['colorToken'][]

/**
 * The choice among `choices` that `value` names, or undefined: narrows what
 * a Selector hands back (a string) to the choice's type without a cast.
 */
export function findChoice<Choice extends string>(
  choices: readonly Choice[],
  value: string,
): Choice | undefined {
  return choices.find((choice) => choice === value)
}
