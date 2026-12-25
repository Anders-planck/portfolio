import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { formatNoteCount } from '../../entities/note/format-note-count'
import type { NoteRow } from '../../entities/note/note-draft'
import { toNoteStatus } from '../../entities/note/note-status'
import { toPublicationLabel } from '../../entities/note/to-publication-label'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'

const NOTES_COPY = CMS_MESSAGES.notes

export function toRowTitle({ title }: NoteRow) {
  return title === '' ? NOTES_COPY.untitled : title
}

export function toLocaleCodes(row: NoteRow) {
  return row.locales
    .map((locale) => CMS_MESSAGES.locale.names[locale])
    .join(NOTES_COPY.localeSeparator)
}

/** Topic and minutes; a scheduled publish keeps its time in sight. */
function toRowFacts({ topic, readingMinutes, publication }: NoteRow) {
  const isScheduled =
    publication.kind === 'scheduled' ||
    (publication.kind === 'published' && publication.scheduledEditAt !== null)
  return [
    NOTES_COPY.topics[topic],
    ...(readingMinutes === null
      ? []
      : [NOTES_COPY.readingTime(formatNoteCount(readingMinutes, 'it'))]),
    ...(isScheduled ? [toPublicationLabel(publication)] : []),
  ].join(' · ')
}

/** The notes as rows: a click opens one in the panel. */
export function NotesList({
  rows,
  openKey,
  onOpen,
}: {
  rows: readonly NoteRow[]
  openKey: string | null
  onOpen: (key: string) => void
}) {
  const isPhone = useIsPhoneCms()
  return (
    <CmsList label={NOTES_COPY.title}>
      {rows.map((row) => {
        const status = toNoteStatus(row.publication)
        // Every row is 64px, its divider included; the last one has none.
        const height = row === rows.at(-1) ? 'min-h-11.5' : 'min-h-11.25'
        return (
          <CmsRow
            key={row.key}
            title={toRowTitle(row)}
            description={toRowFacts(row)}
            meta={
              <Text
                type="supporting"
                size="xsm"
                color="secondary"
                className="leading-snug"
              >
                {toLocaleCodes(row)}
              </Text>
            }
            end={
              <HStack
                align="center"
                className={`${height} ${isPhone ? '' : 'w-23'}`}
              >
                <CmsStatus tone={status.tone} label={status.label} />
              </HStack>
            }
            hasChevron
            isTitleWrapped
            isSelected={row.key === openKey}
            onClick={() => {
              onOpen(row.key)
            }}
          />
        )
      })}
    </CmsList>
  )
}
