import { parseNoteMarkdown } from '../notes/markdown'
import { toProseTextsFromNoteBody } from '../notes/prose'
import type { Locale } from './locales'
import { pickProfileContentFields } from './profile'
import type { Snapshot, SnapshotOf } from './snapshot'

/**
 * The prose fields of a document: the copy a visitor reads, where figures
 * must be metric references (ADR 0004). Addresses (email, link targets),
 * settings (scroll shares, angles) and dedicated date or period fields (a
 * face's year, a milestone's dates) are not prose, so they are never listed.
 */

export interface ProseField {
  field: string
  locale: Locale | null
  text: string
}

// A new member of `Snapshot` stops this from typechecking until its prose
// fields are listed here.
export function toProseFieldsFromSnapshot(snapshot: Snapshot): ProseField[] {
  switch (snapshot.collection) {
    case 'profile':
      return toProseFieldsFromProfile(snapshot)
    case 'note':
      return toProseFieldsFromNote(snapshot)
    case 'page':
      return toProseFieldsFromPage(snapshot)
    case 'scene':
      return snapshot.content.flatMap(({ locale, faces }) =>
        faces.map(({ faceKey, label }) => ({
          field: `faces.${faceKey}.label`,
          locale,
          text: label,
        })),
      )
    case 'project':
      return toProseFieldsFromProject(snapshot)
    case 'milestone':
      return toProseFieldsFromMilestone(snapshot)
    case 'appearance':
      return []
    case 'siteSettings':
      return snapshot.content.flatMap(({ locale, labels, seo }) => [
        ...Object.entries(labels ?? {}).map(([name, label]) => ({
          field: `labels.${name}`,
          locale,
          text: label,
        })),
        ...Object.entries(seo).flatMap(([page, { title, description }]) => [
          { field: `seo.${page}.title`, locale, text: title },
          { field: `seo.${page}.description`, locale, text: description },
        ]),
      ])
  }
}

function toProseFieldsFromMilestone(
  snapshot: SnapshotOf<'milestone'>,
): ProseField[] {
  return snapshot.content.flatMap(
    ({
      locale,
      title,
      faceLabel,
      indexLabel,
      percorsoTitle,
      note,
      bullets,
      tags,
    }) => [
      { field: 'title', locale, text: title },
      { field: 'faceLabel', locale, text: faceLabel ?? '' },
      { field: 'indexLabel', locale, text: indexLabel ?? '' },
      { field: 'percorsoTitle', locale, text: percorsoTitle ?? '' },
      { field: 'note', locale, text: note ?? '' },
      ...(bullets ?? []).map((text, position) => ({
        field: `bullets.${String(position)}`,
        locale,
        text,
      })),
      ...(tags ?? []).map((text, position) => ({
        field: `tags.${String(position)}`,
        locale,
        text,
      })),
    ],
  )
}

function toProseFieldsFromProfile(
  snapshot: SnapshotOf<'profile'>,
): ProseField[] {
  const { name, skills, links } = snapshot.fields
  const shared: ProseField[] = [
    { field: 'name', locale: null, text: name },
    ...Object.entries(skills).map(([area, text]) => ({
      field: `skills.${area}`,
      locale: null,
      text,
    })),
    ...links.map((link, position) => ({
      field: `links.${String(position)}.label`,
      locale: null,
      text: link.label,
    })),
  ]
  const localized = snapshot.content.flatMap(({ locale, ...record }) => {
    const { stats, ...copy } = pickProfileContentFields(record)
    return [
      ...Object.entries(copy).map(([field, text]) => ({ field, locale, text })),
      ...stats.flatMap(({ label, value }, position) => [
        { field: `stats.${String(position)}.label`, locale, text: label },
        { field: `stats.${String(position)}.value`, locale, text: value },
      ]),
    ]
  })
  return [...shared, ...localized]
}

/** A note's slug, topic and project keys are not prose; its copy is. */
function toProseFieldsFromNote(snapshot: SnapshotOf<'note'>): ProseField[] {
  return snapshot.content.flatMap(({ locale, title, summary, body }) => [
    { field: 'title', locale, text: title },
    { field: 'summary', locale, text: summary },
    ...toProseTextsFromNoteBody(parseNoteMarkdown(body).blocks).map((text) => ({
      field: 'body',
      locale,
      text,
    })),
  ])
}

function toProseFieldsFromPage(snapshot: SnapshotOf<'page'>): ProseField[] {
  return snapshot.content.flatMap(({ locale, chapters }) =>
    chapters.flatMap((chapter) => {
      const { chapterKey, eyebrow, title, body, points, ctas } = chapter
      const prefix = `chapters.${chapterKey}`
      return [
        { field: `${prefix}.eyebrow`, locale, text: eyebrow },
        {
          field: `${prefix}.indexLabel`,
          locale,
          text: chapter.indexLabel ?? '',
        },
        { field: `${prefix}.title`, locale, text: title },
        { field: `${prefix}.body`, locale, text: body },
        ...points.map((text, position) => ({
          field: `${prefix}.points.${String(position)}`,
          locale,
          text,
        })),
        ...ctas.map((cta, position) => ({
          field: `${prefix}.ctas.${String(position)}.label`,
          locale,
          text: cta.label,
        })),
      ]
    }),
  )
}

/** A project's copy; its period and addresses are dedicated fields, not prose. */
function toProseFieldsFromProject(
  snapshot: SnapshotOf<'project'>,
): ProseField[] {
  const shared: ProseField[] = [
    {
      field: 'organization',
      locale: null,
      text: snapshot.fields.organization,
    },
  ]
  const localized = snapshot.content.flatMap((record) => {
    const { locale } = record
    const single = (
      [
        'title',
        'line',
        'proof',
        'subtitle',
        'problemTitle',
        'problem',
        'architectureNote',
        'whenText',
        'sourceText',
        'aiProduct',
        'aiDev',
        'aiShareLabel',
        'learned',
        'seoTitle',
        'seoDescription',
      ] as const
    ).map((field) => ({ field, locale, text: record[field] }))
    return [
      ...single,
      ...record.stats.flatMap(({ label, value }, position) => [
        { field: `stats.${String(position)}.label`, locale, text: label },
        { field: `stats.${String(position)}.value`, locale, text: value },
      ]),
      ...record.architecture.flatMap(({ title, detail }, position) => [
        {
          field: `architecture.${String(position)}.title`,
          locale,
          text: title,
        },
        {
          field: `architecture.${String(position)}.detail`,
          locale,
          text: detail,
        },
      ]),
      ...record.limits.map((text, position) => ({
        field: `limits.${String(position)}`,
        locale,
        text,
      })),
    ]
  })
  return [...shared, ...localized]
}
