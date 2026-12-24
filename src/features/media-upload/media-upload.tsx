import { Button } from '@astryxdesign/core/Button'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useRef, useState } from 'react'

import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice, type CmsNoticeTone } from '../../shared/ui/cms/cms-notice'
import type { UploadCommands } from './upload-media-file'
import {
  canRetryUpload,
  type UploadFailure,
  type UploadState,
  useMediaUpload,
} from './use-media-upload'

const UPLOAD_COPY = CMS_MEDIA_MESSAGES.upload

const MEGABYTES = new Intl.NumberFormat('it', {
  style: 'unit',
  unit: 'megabyte',
  maximumFractionDigits: 0,
})

/** The names people know the types by. */
const TYPE_NAMES: Readonly<Record<string, string>> = {
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'application/pdf': 'PDF',
}

/** How the server's limits read in the copy: `JPEG, PNG o PDF` and `10 MB`. */
export function toLimitsCopy(
  acceptedMimes: readonly string[],
  maxBytes: number,
) {
  const names = acceptedMimes.map((mime) => TYPE_NAMES[mime] ?? mime)
  const last = names.pop() ?? ''
  return {
    types:
      names.length === 0 ? last : UPLOAD_COPY.lastType(names.join(', '), last),
    maxSize: MEGABYTES.format(maxBytes / (1024 * 1024)),
  }
}

export interface MediaUploadProps {
  isDisabled: boolean
  /** The server's allowlist (`media.listMedia` limits); it decides again. */
  acceptedMimes: readonly string[]
  maxBytes: number
  onCreateUploadUrl: UploadCommands['createUploadUrl']
  onCompleteUpload: UploadCommands['completeUpload']
}

/**
 * One upload, asked for by the button or by dropping a file: it starts at
 * once, one file at a time, with its progress, its outcome and a retry of the
 * same upload when one can help. The screen places the three parts.
 */
export function useMediaUploadParts({
  isDisabled,
  acceptedMimes,
  maxBytes,
  onCreateUploadUrl,
  onCompleteUpload,
}: MediaUploadProps) {
  const { uploadState, startUpload, retryUpload } = useMediaUpload(
    { createUploadUrl: onCreateUploadUrl, completeUpload: onCompleteUpload },
    acceptedMimes,
  )
  const [hasSkippedFiles, setHasSkippedFiles] = useState(false)
  const announce = useAnnounce()
  const input = useRef<HTMLInputElement>(null)
  const isBusy = isDisabled || uploadState.kind === 'uploading'
  const limits = toLimitsCopy(acceptedMimes, maxBytes)

  const take = (files: FileList | null) => {
    const [first] = files ?? []
    if (first === undefined || isBusy) {
      return
    }
    const hasMore = (files?.length ?? 0) > 1
    setHasSkippedFiles(hasMore)
    if (hasMore) {
      announce(UPLOAD_COPY.onlyFirst)
    }
    void startUpload(first)
  }

  return {
    button: (
      <>
        <Button
          variant="primary"
          icon={<CmsIcon name="publish" />}
          label={UPLOAD_COPY.button}
          isDisabled={isDisabled}
          isLoading={uploadState.kind === 'uploading'}
          onClick={() => input.current?.click()}
        />
        <input
          ref={input}
          type="file"
          className="hidden"
          aria-label={UPLOAD_COPY.inputLabel}
          accept={acceptedMimes.join(',')}
          onChange={(event) => {
            take(event.target.files)
            // The same file again is a new choice.
            event.target.value = ''
          }}
        />
      </>
    ),
    status: (
      <UploadStatus
        uploadState={uploadState}
        limits={limits}
        hasSkippedFiles={hasSkippedFiles}
        onRetry={retryUpload}
      />
    ),
    dropZone: (
      <VStack
        align="center"
        className={`rounded-lg border border-dashed border-rim-drop px-5 py-5 text-center ${isDisabled ? 'opacity-50' : ''}`}
        onDragOver={(event) => {
          // Without this the browser opens the dropped file instead.
          event.preventDefault()
        }}
        onDrop={(event) => {
          event.preventDefault()
          take(event.dataTransfer.files)
        }}
      >
        <Text type="body" weight="semibold">
          {UPLOAD_COPY.dropTitle}
        </Text>
        <Text type="body" color="secondary">
          {UPLOAD_COPY.dropHint(limits.types)}
        </Text>
      </VStack>
    ),
  }
}

const STATE_TONES = {
  uploading: 'info',
  recorded: 'ok',
  failed: 'err',
} as const satisfies Record<string, CmsNoticeTone>

export function UploadStatus({
  uploadState,
  limits,
  hasSkippedFiles,
  onRetry,
}: {
  uploadState: UploadState
  limits: ReturnType<typeof toLimitsCopy>
  hasSkippedFiles: boolean
  onRetry: () => Promise<void>
}) {
  if (uploadState.kind === 'idle') {
    return null
  }
  const canRetry =
    uploadState.kind === 'failed' && canRetryUpload(uploadState.problem)
  return (
    <CmsNotice
      tone={STATE_TONES[uploadState.kind]}
      action={
        canRetry ? (
          <Button label={UPLOAD_COPY.retry} clickAction={onRetry} />
        ) : undefined
      }
    >
      {toStatusText(uploadState, limits)}
      {hasSkippedFiles ? ` ${UPLOAD_COPY.onlyFirst}` : ''}
    </CmsNotice>
  )
}

function toStatusText(
  uploadState: Exclude<UploadState, { kind: 'idle' }>,
  limits: ReturnType<typeof toLimitsCopy>,
) {
  switch (uploadState.kind) {
    case 'uploading':
      return UPLOAD_COPY.uploading(uploadState.fileName)
    case 'recorded':
      return UPLOAD_COPY.recorded(uploadState.fileName)
    case 'failed':
      return toFailureText(uploadState.problem, limits)
  }
}

function toFailureText(
  failure: UploadFailure,
  limits: ReturnType<typeof toLimitsCopy>,
) {
  switch (failure) {
    case 'type-not-allowed':
      return UPLOAD_COPY.typeNotAllowed(limits.types)
    case 'too-large':
      return UPLOAD_COPY.tooLarge(limits.maxSize)
    default:
      return UPLOAD_COPY.problems[failure]
  }
}
