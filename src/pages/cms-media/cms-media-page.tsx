import { useQuery } from '@tanstack/react-query'
import { useAction, useMutation } from 'convex/react'

import { api } from '../../../convex/_generated/api'
import { mediaLibraryQueryOptions } from '../../entities/media/media-library-query-options'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { MediaPage } from './media-page'

/**
 * `/cms/media`: the Media screen on the owner's Convex functions. `MediaPage`
 * renders what it is given; this reads the library and hands it the commands.
 */
export function CmsMediaPage() {
  const library = useQuery(mediaLibraryQueryOptions())
  const createUploadUrl = useAction(api.media.createUploadUrl)
  const completeUpload = useAction(api.media.completeUpload)
  const saveAlt = useMutation(api.media.saveAlt)

  if (library.data === undefined) {
    return (
      <>
        <CmsPageHeader title={CMS_MEDIA_MESSAGES.title} />
        {library.isError ? (
          <CmsNotice tone="err">{CMS_MEDIA_MESSAGES.loadFailed}</CmsNotice>
        ) : (
          <CmsLoading />
        )}
      </>
    )
  }
  return (
    <MediaPage
      library={library.data}
      onCreateUploadUrl={createUploadUrl}
      onCompleteUpload={completeUpload}
      onSaveAlt={saveAlt}
      renderAssistant={({ mediaId, locale, ...field }) => (
        <AiAssist
          target={{ kind: 'media-alt', mediaId, locale }}
          modes={['alt-text']}
          {...field}
        />
      )}
    />
  )
}
