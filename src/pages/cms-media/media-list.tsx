import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { MediaEntry } from '../../entities/media/media-library-query-options'
import { toMediaDetails } from '../../entities/media/to-media-labels'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { toAltStatus, toUsageSummary } from './to-media-row-view'

const LIST_COPY = CMS_MEDIA_MESSAGES.list

function Lead({ preview }: { preview: MediaEntry['preview'] }) {
  const isPhone = useIsPhoneCms()
  return (
    <Center
      className={`border-rim shrink-0 overflow-hidden rounded-md border ${isPhone ? 'h-11 w-13' : 'h-14 w-21'}`}
    >
      {preview === null ? (
        <Text type="supporting" weight="semibold">
          {LIST_COPY.pdf}
        </Text>
      ) : (
        // The file name beside it names the row.
        <img src={preview.src} alt="" className="size-full object-cover" />
      )}
    </Center>
  )
}

/** CMS Media: one row per upload, newest first. */
export function MediaList({
  entries,
  openId,
  onOpen,
  hasUnsaved,
}: {
  entries: readonly MediaEntry[]
  openId: MediaEntry['mediaId'] | null
  onOpen: (mediaId: MediaEntry['mediaId']) => void
  /** True when a text typed for this image did not reach the backend. */
  hasUnsaved: (mediaId: MediaEntry['mediaId']) => boolean
}) {
  const isPhone = useIsPhoneCms()
  return (
    <CmsList label={LIST_COPY.label}>
      {entries.map((entry, index) => (
        <CmsRow
          key={entry.mediaId}
          lead={
            // With the row's padding and divider, the board's 76px row.
            <HStack
              className={index === entries.length - 1 ? 'h-14.5' : 'h-14.25'}
              align="center"
            >
              <Lead preview={entry.preview} />
            </HStack>
          }
          title={entry.fileName}
          description={
            isPhone ? (
              toUsageSummary(entry.usages)
            ) : (
              <>
                {toUsageSummary(entry.usages)}
                <br />
                {toMediaDetails(entry)}
              </>
            )
          }
          end={
            <HStack className={isPhone ? '' : 'min-w-32'}>
              <CmsStatus
                {...(hasUnsaved(entry.mediaId)
                  ? { tone: 'err', label: LIST_COPY.notSaved }
                  : toAltStatus(entry))}
              />
            </HStack>
          }
          isSelected={openId === entry.mediaId}
          onClick={() => {
            onOpen(entry.mediaId)
          }}
        />
      ))}
    </CmsList>
  )
}
