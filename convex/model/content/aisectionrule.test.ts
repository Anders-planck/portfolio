import { expect, test } from 'vitest'

import { findMissingAiSections, projectAiSectionRule } from './aisectionrule'
import { toNoteWithFigure } from './mediachecks.fixture'

test('a project locale with both AI parts written passes', () => {
  expect(
    findMissingAiSections([
      { locale: 'it', aiProduct: 'Riassume i ticket.', aiDev: 'Revisione.' },
    ]),
  ).toEqual([])
})

test('an empty part blocks for its field and locale', () => {
  expect(
    findMissingAiSections([
      { locale: 'it', aiProduct: 'Riassume i ticket.', aiDev: 'Revisione.' },
      { locale: 'en', aiProduct: ' ', aiDev: 'Review.' },
    ]),
  ).toEqual([
    {
      rule: 'project-ai-section',
      severity: 'block',
      field: 'aiProduct',
      locale: 'en',
      message: 'The AI section is empty',
    },
  ])
})

test('a document without an AI section is not checked', () => {
  expect(projectAiSectionRule(toNoteWithFigure(['it']))).toEqual([])
})
