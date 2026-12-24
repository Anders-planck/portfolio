import { expect, test } from 'vitest'

import { createProject, createScene } from '../home/home.fixture'
import { projectTitleRule } from './projecttitlerule'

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
  const project = createProject('x', 1)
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
  expect(projectTitleRule(createProject('ok', 1))).toEqual([])
  expect(projectTitleRule(createScene())).toEqual([])
})
