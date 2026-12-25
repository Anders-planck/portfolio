import { expect, test } from 'vitest'

import { createProject, createScene } from '../home/home.fixture'
import { projectTitleRule } from './projecttitlerule'

/** A project with both its Italian titles written. */
function createTitledProject(key: string) {
  const project = createProject(key, 1)
  return {
    ...project,
    content: project.content.map((copy) => ({
      ...copy,
      problemTitle: `Problem ${key}`,
    })),
  }
}

test('a new project, with no copy at all, does not publish', () => {
  const empty = { ...createProject('nuovo', 10), content: [] }

  expect(projectTitleRule(empty)).toEqual([
    {
      rule: 'project-title',
      severity: 'block',
      field: 'title',
      locale: 'it',
      message: 'A project needs its title in Italian',
    },
  ])
})

test('a blank Italian title is refused even if another locale has one', () => {
  const project = createTitledProject('x')
  const [written] = project.content
  if (written === undefined) {
    throw new Error('the fixture has Italian copy')
  }
  const italian = { ...written, title: ' ' }
  const english = { ...written, locale: 'en' as const, title: 'Title' }

  expect(
    projectTitleRule({ ...project, content: [italian, english] }),
  ).toMatchObject([{ field: 'title', locale: 'it' }])
})

test('a project with an Italian title passes, and so does any other collection', () => {
  expect(projectTitleRule(createTitledProject('ok'))).toEqual([])
  expect(projectTitleRule(createScene())).toEqual([])
})

test('a blank Italian problem title is refused: the page would show its chapter with no heading', () => {
  const project = createTitledProject('x')
  const [written] = project.content
  if (written === undefined) {
    throw new Error('the fixture has Italian copy')
  }

  expect(
    projectTitleRule({
      ...project,
      content: [{ ...written, problemTitle: ' ' }],
    }),
  ).toEqual([
    {
      rule: 'project-problem-title',
      severity: 'block',
      field: 'problemTitle',
      locale: 'it',
      message: 'A project needs its problem title in Italian',
    },
  ])
})

test('a blank problem title in another language is left to the translation rules', () => {
  const project = createTitledProject('x')
  const [written] = project.content
  if (written === undefined) {
    throw new Error('the fixture has Italian copy')
  }
  const english = { ...written, locale: 'en' as const, problemTitle: ' ' }

  expect(projectTitleRule({ ...project, content: [written, english] })).toEqual(
    [],
  )
})
