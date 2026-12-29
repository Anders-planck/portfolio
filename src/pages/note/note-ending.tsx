import { Card } from '@astryxdesign/core/Card'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import {
  profileQueryOptions,
  toPublishedProfile,
} from '../../entities/profile/profile-query-options'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { Ritratto } from '../../shared/ui/ritratto'
import { NOTE_PAGE_COPY } from './note-page-copy'

const ACTION_CLASSES =
  'inline-flex min-h-12 items-center rounded-full px-6 py-3 font-semibold no-underline'

/**
 * The end of every note (board Nota): it asks how the reader does it, with
 * the Profile's address to write to and the way back to the notes; the
 * portrait reads at its foot, its head above the panel; under the text on a
 * phone.
 */
export function NoteEnding() {
  const locale = useLocale()
  const notePageCopy = NOTE_PAGE_COPY[locale]
  const profile = toPublishedProfile(useQuery(profileQueryOptions(locale)).data)
  const contactLabel = profile?.content?.contactLabel ?? ''

  return (
    <Card
      padding={6}
      className="relative mt-16 overflow-visible border-transparent max-lg:mt-6 max-lg:border-b-0 max-lg:pb-64"
    >
      <Stack gap={2} align="start">
        <Text
          size="xl"
          weight="bold"
          display="block"
          className="leading-row-title"
        >
          {notePageCopy.endingTitle}
        </Text>
        <Text color="secondary" display="block" className="text-prose">
          {notePageCopy.endingLine}
        </Text>
        <Stack direction="horizontal" gap={2} className="mt-3 flex-wrap">
          {profile !== null && contactLabel !== '' && (
            <Link
              href={`mailto:${profile.fields.email}`}
              color="inherit"
              weight="semibold"
              className={`${ACTION_CLASSES} bg-accent-bg text-on-accent`}
            >
              {contactLabel}
            </Link>
          )}
          <Link
            href={toPathnameInLocale('/note', locale)}
            color="inherit"
            weight="semibold"
            className={`${ACTION_CLASSES} bg-neutral`}
          >
            {notePageCopy.moreNotes}
          </Link>
        </Stack>
      </Stack>
      <Stack className="absolute right-6 bottom-0 max-lg:hidden">
        <Ritratto gesture="legge" heightRem={14.5} />
      </Stack>
      <Stack className="absolute bottom-0 left-1/2 -translate-x-1/2 lg:hidden">
        <Ritratto gesture="legge" heightRem={14} />
      </Stack>
    </Card>
  )
}
