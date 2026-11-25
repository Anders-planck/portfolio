import type { RulesOverview } from './rules-overview'

/** Regole as a fresh backend reads it, with three terms stored. */
export const RULES_OVERVIEW: RulesOverview = {
  checks: [
    { kind: 'always-on', key: 'metric-numbers' },
    {
      kind: 'configurable',
      key: 'placeholder',
      isEnabled: true,
      severity: 'block',
    },
    { kind: 'always-on', key: 'reserved-terms' },
    {
      kind: 'configurable',
      key: 'project-ai-section',
      isEnabled: true,
      severity: 'block',
    },
    { kind: 'always-on', key: 'alt-text' },
    {
      kind: 'configurable',
      key: 'translation-coverage',
      isEnabled: true,
      severity: 'warn',
    },
    {
      kind: 'configurable',
      key: 'image-weight',
      isEnabled: false,
      severity: 'warn',
    },
    {
      kind: 'configurable',
      key: 'unreviewed-ai',
      isEnabled: true,
      severity: 'block',
    },
  ],
  reservedTermCount: 3,
}
