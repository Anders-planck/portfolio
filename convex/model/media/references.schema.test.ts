import type { ValidatorJSON } from 'convex/values'
import { expect, test } from 'vitest'

import schema from '../../schema'

/**
 * Every field of the schema that names a media, and why the usage count
 * (`findMediaReferences`) covers it or need not. A new one fails here until
 * it is counted: otherwise «Elimina» would delete a media the site shows.
 * A note body names media in its text (`::figure`), which no schema shows:
 * `media.remove.test.ts` covers it.
 */
const MEDIA_FIELDS: Readonly<Record<string, string>> = {
  'profile.cvMediaId': 'counted: the CV in Profilo',
  'snapshot.fields.cvMediaId': 'counted: the CV in Profilo',
  'siteSettings.content[].seo.*.ogMediaId': 'counted: a share image (OG)',
  'snapshot.content[].seo.*.ogMediaId': 'counted: a share image (OG)',
  'mediaAlt.mediaId': 'not a place: the alt of the media itself',
  'aiSuggestions.target.mediaId': 'not a place: an alt the assistant drafts',
  'releases.mediaFiles[].mediaId':
    'read by rollback; «Elimina per sempre» counts it through releaseFiles',
  'releases.failure.mediaIds[]':
    'not a place: the files that failed a scheduled release, once due',
  'releaseFiles.mediaId':
    'counted by «Elimina per sempre»: a release in Cronologia swapped its file',
}

/**
 * A validator's JSON form. It rests on a Convex internal (`json` is out of
 * the public types): if that goes, this throws rather than passing.
 */
function toJson(validator: object): ValidatorJSON {
  const json = 'json' in validator ? validator.json : undefined
  if (
    typeof json !== 'object' ||
    json === null ||
    !('type' in json) ||
    typeof json.type !== 'string'
  ) {
    throw new Error('A validator without its JSON form')
  }
  return json as ValidatorJSON
}

/** The paths of fields that hold a media id, or a string named like one. */
function findMediaFields(node: ValidatorJSON, path: string): string[] {
  switch (node.type) {
    case 'id':
      return node.tableName === 'media' ? [path] : []
    case 'array':
      return findMediaFields(node.value, `${path}[]`)
    case 'union':
      return node.value.flatMap((member) => findMediaFields(member, path))
    case 'record':
      return findMediaFields(node.values.fieldType, `${path}{}`)
    case 'object':
      return Object.entries(node.value).flatMap(([key, { fieldType }]) => {
        const fieldPath = `${path}.${key}`
        const isNamedLikeOne =
          /mediaId$/i.test(key) && fieldType.type !== 'object'
        return [
          ...(isNamedLikeOne ? [fieldPath] : []),
          ...findMediaFields(fieldType, fieldPath),
        ]
      })
    default:
      return []
  }
}

test('every field that names a media is counted as a use, or says why not', () => {
  const found = Object.entries(schema.tables).flatMap(([table, definition]) =>
    findMediaFields(toJson(definition.validator), table),
  )
  const shapes = new Set(
    found.map((path) =>
      path
        // A stored document (a version, a Cestino entry) is its snapshot.
        .replace(/^(versions|trash)\.snapshot/, 'snapshot')
        .replace(/\.seo\.\w+\./, '.seo.*.'),
    ),
  )

  expect([...shapes].sort()).toEqual(Object.keys(MEDIA_FIELDS).sort())
})
