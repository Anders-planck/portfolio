import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import type { NoteRow } from '../../entities/note/note-draft'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { type Locale, LOCALES } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'

const COPY = CMS_NOTE_MESSAGES.panel

const TRANSLATIONS_QUERY_OPTIONS = convexQueryOptions(
  api.translations.getOverview,
  {},
)
const PENDING_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.getPendingChanges,
  {},
)

const BAR_CLASSES = {
  missing: 'border-border-strong',
  review: 'border-(--cms-changed-color)',
  unpublished: 'border-(--cms-changed-color)',
  published: 'border-accent',
  written: 'border-accent',
} as const

/** Where each language of a note stands, from the drafts and the site. */
function useLocaleStates(row: NoteRow) {
  const translations = useQuery(TRANSLATIONS_QUERY_OPTIONS)
  const pending = useQuery(PENDING_QUERY_OPTIONS)
  const cells = translations.data?.find(
    ({ collection, key }) => collection === 'note' && key === row.key,
  )?.cells
  const changes = pending.data?.documents.find(
    ({ collection, key }) => collection === 'note' && key === row.key,
  )?.changes
  const toState = (locale: Locale): keyof typeof BAR_CLASSES => {
    if (!row.locales.includes(locale)) {
      return 'missing'
    }
    const tally = cells?.find((cell) => cell.locale === locale)?.tally
    if (tally && tally.missing + tally.toReview + tally.stale > 0) {
      return 'review'
    }
    if (row.publication.kind !== 'published') {
      return 'written'
    }
    return changes?.some((change) => change.locale === locale)
      ? 'unpublished'
      : 'published'
  }
  return {
    isPending: translations.isPending || pending.isPending,
    isError: translations.isError || pending.isError,
    toState,
  }
}

/** One bar per language: on the site, to review, or still missing. */
export function NoteLocaleBars({ row }: { row: NoteRow }) {
  const { isPending, isError, toState } = useLocaleStates(row)
  if (isError) {
    return <CmsNotice tone="err">{COPY.localesFailed}</CmsNotice>
  }
  if (isPending) {
    return <CmsLoading />
  }
  return (
    <VStack gap={2}>
      <Text type="body" size="sm" weight="semibold">
        {COPY.languages}
      </Text>
      <Grid columns={4} gap={1.5}>
        {LOCALES.map((locale) => {
          const state = toState(locale)
          return (
            <VStack
              key={locale}
              className={`border-t-4 pt-1.75 ${BAR_CLASSES[state]}`}
            >
              <Text type="body" weight="semibold">
                {CMS_MESSAGES.locale.names[locale]}
              </Text>
              <Text
                type="supporting"
                color="secondary"
                className="leading-snug"
              >
                {COPY.locale[state]}
              </Text>
            </VStack>
          )
        })}
      </Grid>
    </VStack>
  )
}
