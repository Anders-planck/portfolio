import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { WholeText } from '../../entities/release/whole-text'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import {
  type ActivityRow,
  type ReleaseFacts,
  toActivityText,
} from './to-activity-text'

const COPY = CMS_AUDIT_MESSAGES.activity

const TIME_FORMAT = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit',
})
const DAY_FORMAT = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** "Oggi", "Ieri" or the date, in the owner's time zone. */
function toDayName(at: number): string {
  const day = DAY_FORMAT.format(at)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === DAY_FORMAT.format(Date.now())) {
    return COPY.today
  }
  return day === DAY_FORMAT.format(yesterday) ? COPY.yesterday : day
}

export interface ActivityPageProps {
  /** Newest first. */
  rows: readonly ActivityRow[]
  /** The releases by id, to name the ones the log speaks of. */
  releases: ReadonlyMap<string, ReleaseFacts>
}

/**
 * `/cms/attivita`: what happened to the site and to the owner's access,
 * newest first, day by day. The log names documents and releases, never
 * their texts and never a reserved term.
 */
export function ActivityPage({ rows, releases }: ActivityPageProps) {
  const days = new Map<string, { id: number; row: ActivityRow }[]>()
  rows.forEach((row, position) => {
    const day = toDayName(row.at)
    // The log is append-only and listed newest first, so the position from
    // the end names a row for as long as it is listed.
    const listed = { id: rows.length - position, row }
    days.set(day, [...(days.get(day) ?? []), listed])
  })
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      {rows.length === 0 && <CmsEmpty title={COPY.empty} />}
      {[...days].map(([day, listed]) => (
        <VStack key={day} as="section" gap={3}>
          <Heading level={3} accessibilityLevel={2}>
            {day}
          </Heading>
          <CmsList label={day}>
            {listed.map(({ id, row }) => {
              const { title, detail } = toActivityText(
                row.entry,
                releases,
                row.title,
              )
              return (
                <CmsRow
                  key={id}
                  lead={
                    <Text
                      type="body"
                      size="xsm"
                      color="secondary"
                      className="w-13"
                    >
                      {TIME_FORMAT.format(row.at)}
                    </Text>
                  }
                  title={title}
                  {...(detail === undefined
                    ? {}
                    : { description: <WholeText>{detail}</WholeText> })}
                />
              )
            })}
          </CmsList>
        </VStack>
      ))}
    </>
  )
}
