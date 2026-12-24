import { expect, test } from 'vitest'

import { createScene } from '../home/home.fixture'
import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  EMPTY_PROFILE_FIELDS,
  type ProfileContentFields,
} from './profile'
import { profileTextRule } from './profiletextrule'
import { SEED_PROFILE } from './seed'
import type { SnapshotOf } from './snapshot'

/** The seed Profile as a snapshot: every text the site shows is written. */
function toWrittenProfile(): SnapshotOf<'profile'> {
  return {
    collection: 'profile',
    key: 'main',
    fields: { ...EMPTY_PROFILE_FIELDS, ...SEED_PROFILE.fields },
    content: [
      {
        ...EMPTY_PROFILE_CONTENT_FIELDS,
        ...SEED_PROFILE.localeEdit.content,
        locale: 'it',
      },
    ],
  }
}

function withItalian(
  profile: SnapshotOf<'profile'>,
  content: Partial<ProfileContentFields>,
): SnapshotOf<'profile'> {
  return {
    ...profile,
    content: profile.content.map((record) => ({ ...record, ...content })),
  }
}

test('a Profile with every text the site shows passes', () => {
  expect(profileTextRule(toWrittenProfile())).toEqual([])
})

test('an emptied Profile blocks on every text Home, the footer and Percorso show', () => {
  const emptied: SnapshotOf<'profile'> = {
    ...toWrittenProfile(),
    fields: { ...EMPTY_PROFILE_FIELDS, isAvailable: true, email: 'a@b.it' },
    content: [{ ...EMPTY_PROFILE_CONTENT_FIELDS, locale: 'it' }],
  }

  const findings = profileTextRule(emptied)

  expect(
    findings.map(({ field, locale }) => `${field}:${String(locale)}`),
  ).toEqual([
    'name:null',
    'skills.frontend:null',
    'skills.backend:null',
    'skills.infra:null',
    'statusLabel:it',
    'availabilityLabel:it',
    'titleLine1:it',
    'titleLine2:it',
    'subtitle:it',
    'contactLabel:it',
    'percorsoTitle:it',
  ])
})

test('a Profile with no Italian copy at all blocks on its Italian texts', () => {
  const findings = profileTextRule({ ...toWrittenProfile(), content: [] })

  expect(findings.map(({ field }) => field)).toContain('titleLine1')
  expect(findings.map(({ field }) => field)).toContain('percorsoTitle')
})

test('a blank text counts as empty', () => {
  expect(
    profileTextRule(withItalian(toWrittenProfile(), { percorsoTitle: ' \n' })),
  ).toMatchObject([{ rule: 'profile-text', field: 'percorsoTitle' }])
})

test('the dot’s name and the contact button’s text are needed only while they show', () => {
  const written = toWrittenProfile()
  const profile = withItalian(
    {
      ...written,
      fields: { ...written.fields, isAvailable: false, email: '' },
    },
    { availabilityLabel: '', contactLabel: '' },
  )

  expect(profileTextRule(profile)).toEqual([])
})

test('the texts Percorso hides or replaces when empty never block', () => {
  const profile = withItalian(toWrittenProfile(), {
    percorsoLead: '',
    languages: '',
    percorsoOpeningIndexLabel: '',
    percorsoClosingIndexLabel: '',
    stats: [],
  })

  expect(profileTextRule(profile)).toEqual([])
})

test('a stat with an empty label or value blocks', () => {
  const profile = withItalian(toWrittenProfile(), {
    stats: [{ label: '', value: '{{m:sdk-downloads}}' }],
  })

  expect(profileTextRule(profile)).toMatchObject([
    { field: 'stats.0.label', locale: 'it' },
  ])
})

test('an empty translation never blocks: the site falls back to Italian', () => {
  const profile = toWrittenProfile()
  const english = { ...EMPTY_PROFILE_CONTENT_FIELDS, locale: 'en' as const }

  expect(
    profileTextRule({ ...profile, content: [...profile.content, english] }),
  ).toEqual([])
  expect(profileTextRule(createScene())).toEqual([])
})
