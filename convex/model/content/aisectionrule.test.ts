import { expect, test } from 'vitest'

import { createProjectSnapshot } from '../projects/projects.fixture'
import { findMissingAiSections, projectAiSectionRule } from './aisectionrule'
import { toNoteWithFigure } from './mediachecks.fixture'

test('a project locale with both AI parts written passes', () => {
  expect(
    findMissingAiSections([
      { locale: 'it', aiProduct: 'Riassume i ticket.', aiDev: 'Revisione.' },
    ]),
  ).toEqual([])
})

test('an empty Italian part blocks for its field; a translation never blocks', () => {
  expect(
    findMissingAiSections([
      { locale: 'it', aiProduct: ' ', aiDev: 'Revisione.' },
      { locale: 'en', aiProduct: ' ', aiDev: '' },
    ]),
  ).toEqual([
    {
      rule: 'project-ai-section',
      severity: 'block',
      field: 'aiProduct',
      locale: 'it',
      message: 'The AI section is empty',
    },
  ])
})

test('a project reads its AI section from every locale it has', () => {
  expect(
    projectAiSectionRule(
      createProjectSnapshot('expo', {
        content: { aiProduct: 'Riassume.', aiDev: '' },
      }),
    ),
  ).toEqual([
    {
      rule: 'project-ai-section',
      severity: 'block',
      field: 'aiDev',
      locale: 'it',
      message: 'The AI section is empty',
    },
  ])
})

test('a document without an AI section is not checked', () => {
  expect(projectAiSectionRule(toNoteWithFigure(['it']))).toEqual([])
})
