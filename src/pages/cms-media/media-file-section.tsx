import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type RefObject, useRef } from 'react'

import type {
  MediaEntry,
  MediaLibrary,
} from '../../entities/media/media-library-query-options'
import { toUsagePlaces } from '../../entities/media/to-media-labels'
import {
  type MediaUploadProps,
  toLimitsCopy,
  UploadStatus,
} from '../../features/media-upload/media-upload'
import { useMediaUpload } from '../../features/media-upload/use-media-upload'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'

const COPY = CMS_MEDIA_MESSAGES.panel

/** What the File section needs from the page: upload calls and «Elimina». */
export interface MediaFileProps {
  limits: MediaLibrary['limits']
  onCreateUploadUrl: MediaUploadProps['onCreateUploadUrl']
  onCompleteUpload: MediaUploadProps['onCompleteUpload']
  onRemove: () => void
  removeRef?: RefObject<HTMLButtonElement | null>
}

/** An image takes another image, a file another file. */
function toSameKindMimes(entry: MediaEntry, mimes: readonly string[]) {
  return mimes.filter(
    (mime) => mime.startsWith('image/') === (entry.kind === 'image'),
  )
}

/**
 * «Sostituisci il file» and «Elimina»: a new file of the same kind keeps
 * the media's id, alts and uses (the site shows it after the next publish);
 * only a media used nowhere can go to the Cestino.
 */
export function MediaFileSection({
  entry,
  file: { limits, onCreateUploadUrl, onCompleteUpload, onRemove, removeRef },
}: {
  entry: MediaEntry
  file: MediaFileProps
}) {
  const input = useRef<HTMLInputElement>(null)
  const mimes = toSameKindMimes(entry, limits.acceptedMimes)
  const { uploadState, startUpload, retryUpload } = useMediaUpload(
    {
      createUploadUrl: onCreateUploadUrl,
      completeUpload: (request) =>
        onCompleteUpload({ ...request, replacesMediaId: entry.mediaId }),
    },
    mimes,
  )
  const places = toUsagePlaces(entry.usages).size
  return (
    <VStack className="gap-2">
      <Text type="body" size="sm" weight="semibold">
        {COPY.fileTitle}
      </Text>
      <HStack gap={2} wrap="wrap">
        <Button
          label={COPY.replace}
          isLoading={uploadState.kind === 'uploading'}
          onClick={() => input.current?.click()}
        />
        <input
          ref={input}
          type="file"
          className="hidden"
          aria-label={COPY.replace}
          accept={mimes.join(',')}
          onChange={(event) => {
            const [picked] = event.target.files ?? []
            if (picked !== undefined) {
              void startUpload(picked)
            }
            // The same file again is a new choice.
            event.target.value = ''
          }}
        />
        <Button
          ref={removeRef ?? null}
          label={COPY.remove}
          // The board fades it a little more than the theme does.
          className="aria-disabled:opacity-45! disabled:opacity-45!"
          isDisabled={places > 0}
          onClick={onRemove}
        />
      </HStack>
      <Text
        type="body"
        size="sm"
        color="secondary"
        as="p"
        className="leading-normal"
      >
        {COPY.fileNote(places)}
      </Text>
      <UploadStatus
        uploadState={uploadState}
        limits={toLimitsCopy(mimes, limits.maxBytes)}
        hasSkippedFiles={false}
        onRetry={retryUpload}
      />
    </VStack>
  )
}
