/* eslint-disable boundaries/dependencies -- The one test that reads the
   backend's rules from here: a field a rule can name must have a name the
   owner reads, so the fields are taken from the rules and the stored shapes
   themselves, never from a list kept by hand. */
import type { GenericValidator } from 'convex/values'
import { expect, test } from 'vitest'

import { toInitialSnapshot } from '../../../convex/model/content/initialsnapshot'
import { toRuleContext } from '../../../convex/model/content/rulecontext.fixture'
import { PUBLISH_RULES } from '../../../convex/model/content/rules'
import {
  type Snapshot,
  snapshotValidator,
} from '../../../convex/model/content/snapshot'
import { createProject } from '../../../convex/model/home/home.fixture'
import { SEED_PAGE, SEED_SCENE } from '../../../convex/model/home/seed'
import { toTranslationFields } from '../../../convex/model/translations/fields'
import { toChapterShortName } from '../../entities/chapter/to-chapter-short-name'
import { CMS_HOME_MESSAGES } from './cms-home-messages'
import { CMS_MESSAGES } from './cms-messages'
import { CMS_PROJECT_MESSAGES } from './cms-project-messages'
import { toFieldLabel } from './to-field-label'
import { findValueName } from './to-value-label'

/** A text every text rule objects to, and a key no list knows. */
const BAD = 'zz [da scrivere] 42 {{m:zz}}'
const LOCALE_SETS = [['it'], ['it', 'en', 'fr', 'de']] as const

/**
 * A value of a stored shape with `text` in every string of it. A list holds
 * the first choice of each union, then the last, so a rule that skips one
 * choice (the hero chapter, which takes its title from the Profile) still
 * meets the others.
 */
function toValue(
  shape: GenericValidator,
  text: string,
  member: 0 | -1 = 0,
): unknown {
  switch (shape.kind) {
    case 'object':
      return Object.fromEntries(
        Object.entries(shape.fields).map(([name, field]) => [
          name,
          toValue(field as GenericValidator, text, member),
        ]),
      )
    case 'array':
      return [toValue(shape.element, text, 0), toValue(shape.element, text, -1)]
    case 'union':
      return toValue(shape.members.at(member) as GenericValidator, text, member)
    case 'record':
      return { [BAD]: toValue(shape.value as GenericValidator, text) }
    case 'literal':
      return shape.value
    case 'float64':
      return 999_999
    case 'boolean':
      return true
    case 'string':
    case 'id':
      return text
    default:
      return null
  }
}

/** Broken documents of every collection: bad texts, then empty ones. */
function toBrokenSnapshots(): Snapshot[] {
  return snapshotValidator.members.flatMap(({ fields }) =>
    [BAD, ''].flatMap((text) =>
      LOCALE_SETS.map((locales) => ({
        collection: toValue(fields.collection, text),
        key: 'key',
        fields: toValue(fields.fields, text),
        // Past Italian the copy is empty, so each field is missing there.
        content: locales.map((locale) => ({
          ...(toValue(
            fields.content.element,
            locale === 'it' ? text : '',
          ) as object),
          locale,
        })),
      })),
    ),
  ) as Snapshot[]
}

/** A project that ends before it starts, which no uniform value makes. */
function toBackwardsProject(): Snapshot {
  const project = createProject('key', 1)
  return {
    ...project,
    fields: {
      ...project.fields,
      startedOn: { year: 2025, month: 8 },
      endedOn: { year: 2019, month: 10 },
    },
  }
}

const CONTEXT = toRuleContext({
  pageChapterKeys: new Map([['key', new Set<string>()]]),
  milestoneFaces: new Map([['other', 1]]),
  noteCount: 999_999,
  reservedTerms: { hasTermIn: (text) => text.startsWith('zz') },
  media: new Map([
    [
      BAD,
      {
        kind: 'image',
        fileName: BAD,
        bytes: 999_999_999,
        altByLocale: new Map(),
        unreviewedAltLocales: new Set(['it' as const]),
      },
    ],
  ]),
})

/** Every name a path holds, but positions and the keys the documents chose. */
function toNames(field: string) {
  return field
    .split('.')
    .filter((name) => !/^\d+$/.test(name) && name !== BAD && name !== '')
}

function listStoredNames(shape: GenericValidator): string[] {
  switch (shape.kind) {
    case 'object':
      return Object.entries(shape.fields).flatMap(([name, field]) => [
        name,
        ...listStoredNames(field as GenericValidator),
      ])
    case 'array':
      return listStoredNames(shape.element)
    case 'union':
      return (shape.members as GenericValidator[]).flatMap(listStoredNames)
    default:
      return []
  }
}

test('every field a rule or a stored shape names has an Italian name', () => {
  const snapshots = [
    ...toBrokenSnapshots(),
    toBackwardsProject(),
    // A page with no chapter, which no uniform value makes.
    toInitialSnapshot({ collection: 'page', key: 'key' }),
  ]
  const found = PUBLISH_RULES.map((rule) =>
    snapshots.flatMap((snapshot) => rule(snapshot, CONTEXT)),
  )
  // A rule these documents do not break would name its fields unchecked.
  expect(
    PUBLISH_RULES.filter((_, index) => found[index]?.length === 0).map(
      ({ name }) => name,
    ),
  ).toEqual([])
  // The texts Traduzioni lists, named there as everywhere else.
  const translated = snapshots.flatMap((snapshot) =>
    toTranslationFields(snapshot, 'it'),
  )
  expect(translated.length).toBeGreaterThan(0)
  const names = new Set([
    ...translated.flatMap(({ field }) => toNames(field)),
    ...found.flat().flatMap(({ field }) => toNames(field)),
    ...snapshotValidator.members.flatMap(({ fields }) => [
      ...listStoredNames(fields.fields),
      ...listStoredNames(fields.content.element),
    ]),
  ])
  expect([...names].filter((name) => toFieldLabel(name) === name)).toEqual([])
})

/** Every stored field of a kind of value, as the path a diff gives it. */
function listFields(
  shape: GenericValidator,
  path: string,
): { path: string; kind: string; value?: string }[] {
  const under = (name: string) => (path === '' ? name : `${path}.${name}`)
  switch (shape.kind) {
    case 'object':
      return Object.entries(shape.fields).flatMap(([name, field]) =>
        listFields(field as GenericValidator, under(name)),
      )
    case 'array':
      return listFields(shape.element, under('0'))
    case 'union':
      return (shape.members as GenericValidator[]).flatMap((member) =>
        listFields(member, path),
      )
    case 'literal':
      // A number is its own name.
      return typeof shape.value === 'string'
        ? [{ path, kind: 'choice', value: shape.value }]
        : []
    case 'boolean':
      return ['true', 'false'].map((value) => ({ path, kind: 'choice', value }))
    case 'string':
      return [{ path, kind: 'text' }]
    default:
      return []
  }
}

test('every value of every choice field has a name', () => {
  const fields = snapshotValidator.members.flatMap(({ fields: stored }) => [
    ...listFields(stored.fields, ''),
    ...listFields(stored.content.element, ''),
  ])
  const texts = new Set(
    fields.filter(({ kind }) => kind === 'text').map(({ path }) => path),
  )
  // The locale of a copy is not a field of the diff, and an empty choice is
  // not written.
  const unnamed = fields.filter(
    ({ path, value }) =>
      value !== undefined &&
      value !== '' &&
      path !== 'locale' &&
      findValueName(path, value) === null,
  )
  expect(unnamed).toEqual([])
  // A free text on the path of a choice would be translated with it.
  expect(
    fields.filter(({ kind, path }) => kind === 'choice' && texts.has(path)),
  ).toEqual([])
})

// A path names a chapter and a face of the home by their keys, which are the
// ones the seed writes: the editor adds neither.
test('a finding says which chapter and which face it is about', () => {
  for (const chapter of SEED_PAGE.localeEdit.content.chapters) {
    const name = toChapterShortName(chapter)
    expect(toFieldLabel(`chapters.${chapter.chapterKey}.title`)).toBe(
      `Capitolo · ${name} · Titolo`,
    )
    expect(toFieldLabel(`chapterMotion.${chapter.chapterKey}`)).toBe(
      `Movimento tra capitoli · ${name}`,
    )
  }
  for (const { faceKey } of SEED_SCENE.localeEdit.content.faces) {
    expect(toFieldLabel(`faces.${faceKey}.label`)).not.toContain(` ${faceKey} `)
  }
})

test('a field is named as its editor names it', () => {
  const { fields, ctas } = CMS_HOME_MESSAGES.pages
  expect(toFieldLabel('chapters.hero.eyebrow')).toBe(
    `Capitolo · Hero · ${fields.eyebrow}`,
  )
  expect(toFieldLabel('chapters.lavori.ctas.0.href')).toBe(
    `Capitolo · Lavori · Invito · 1 · ${ctas.href}`,
  )
  expect(toFieldLabel('links.0.href')).toBe(
    `Link · 1 · ${CMS_MESSAGES.profile.links.href}`,
  )
  const { linkRepo, linkNpm, linkLive } = CMS_PROJECT_MESSAGES.fields
  expect(['links.repo', 'links.npm', 'links.live'].map(toFieldLabel)).toEqual(
    [linkRepo, linkNpm, linkLive].map((name) => `Link · ${name}`),
  )
})
