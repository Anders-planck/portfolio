import { useState } from 'react'

import type {
  MediaEntry,
  MediaLibrary,
} from '../../entities/media/media-library-query-options'
import {
  type MediaUploadProps,
  toLimitsCopy,
  useMediaUploadParts,
} from '../../features/media-upload/media-upload'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { useRemoval } from '../../shared/ui/cms/use-removal'
import type { RenderAssistant } from './media-alt-fields'
import { MediaList } from './media-list'
import { MediaPanel } from './media-panel'
import { RemoveMediaDialog } from './remove-media-dialog'
import { type SaveAlt, useAltDrafts } from './use-alt-drafts'
import { useAltLeaveGuard } from './use-alt-leave-guard'

export interface MediaPageProps {
  /** The AI assistant of an alt field; absent where there is none. */
  renderAssistant?: RenderAssistant
  library: MediaLibrary
  onCreateUploadUrl: MediaUploadProps['onCreateUploadUrl']
  onCompleteUpload: MediaUploadProps['onCompleteUpload']
  onSaveAlt: SaveAlt
}

/**
 * CMS Media (boards `Media`, `TMedia`): upload, every media as a row with how
 * its alt text stands, and the open one's panel. It renders data it is given;
 * `cms-media-page.tsx` wires the Convex functions.
 */
export function MediaPage({
  library,
  onCreateUploadUrl,
  onCompleteUpload,
  onSaveAlt,
  renderAssistant,
}: MediaPageProps) {
  const [openId, setOpenId] = useState<MediaEntry['mediaId'] | null>(null)
  // Read from the live library, so the panel shows alt saved since it opened.
  const open = library.media.find((entry) => entry.mediaId === openId)
  const { acceptedMimes, maxBytes, maxAltLength } = library.limits
  const drafts = useAltDrafts(onSaveAlt, maxAltLength)
  useAltLeaveGuard(drafts, library.media, maxAltLength)
  const removal = useRemoval(() => {
    setOpenId(null)
  })
  const upload = useMediaUploadParts({
    isDisabled: !library.isStorageConfigured,
    acceptedMimes,
    maxBytes,
    onCreateUploadUrl,
    onCompleteUpload,
  })

  return (
    <>
      <CmsPageHeader
        title={CMS_MEDIA_MESSAGES.title}
        description={CMS_MEDIA_MESSAGES.intro(
          toLimitsCopy(acceptedMimes, maxBytes).maxSize,
        )}
        actions={upload.button}
      />
      <StorageNotices library={library} />
      {upload.status}
      {library.media.length === 0 ? (
        <CmsEmpty
          title={CMS_MEDIA_MESSAGES.list.emptyTitle}
          description={CMS_MEDIA_MESSAGES.list.emptyDescription}
        />
      ) : (
        <MediaList
          entries={library.media}
          openId={removal.removal === null ? openId : null}
          onOpen={(mediaId) => {
            removal.rememberRow()
            setOpenId(mediaId)
          }}
          hasUnsaved={drafts.hasUnsaved}
        />
      )}
      {upload.dropZone}
      {open !== undefined && removal.removal === null && (
        <MediaPanel
          entry={open}
          maxAltLength={maxAltLength}
          drafts={drafts}
          renderAssistant={renderAssistant}
          onClose={() => {
            setOpenId(null)
          }}
          file={{
            limits: library.limits,
            onCreateUploadUrl,
            onCompleteUpload,
            onRemove: removal.ask,
            removeRef: removal.removeButton,
          }}
        />
      )}
      {open !== undefined && removal.removal === 'asking' && (
        <RemoveMediaDialog
          mediaId={open.mediaId}
          fileName={open.fileName}
          onClose={removal.cancel}
          onRemoved={removal.finish}
        />
      )}
    </>
  )
}

function StorageNotices({ library }: { library: MediaLibrary }) {
  if (!library.isStorageConfigured) {
    return (
      <CmsNotice tone="warn" lead={CMS_MEDIA_MESSAGES.notConfiguredTitle}>
        {CMS_MEDIA_MESSAGES.notConfiguredDescription}
      </CmsNotice>
    )
  }
  return library.hasImageVariants ? null : (
    <CmsNotice tone="info">{CMS_MEDIA_MESSAGES.originalsOnly}</CmsNotice>
  )
}
