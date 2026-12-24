import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'

import {
  toMediaDetails,
  toUsagePlaces,
} from '../../entities/media/to-media-labels'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { type PendingMedia, toMediaId } from './pending-documents'

const COPY = CMS_PUBLISHING_MESSAGES.publish.changes
const DIFF_COPY = CMS_PUBLISHING_MESSAGES.diff

function FileSide({
  sign,
  name,
  label,
  file,
  className,
}: {
  sign: string
  name: string
  label: string
  file: PendingMedia['from']
  className: string
}) {
  return (
    <HStack
      align="center"
      className={`gap-2.5 rounded-sm px-3 py-2 ${className}`}
    >
      <Text type="body" weight="bold" className="w-3.5 shrink-0 leading-normal">
        <VisuallyHidden>{name}</VisuallyHidden>
        <Text type="body" weight="bold" aria-hidden>
          {sign}
        </Text>
      </Text>
      {file.preview === null ? (
        // No picture to show (a PDF): the box keeps the line's place.
        <HStack className="bg-muted h-10 w-16 shrink-0 rounded-(--cms-thumb-radius)" />
      ) : (
        <img
          src={file.preview.src}
          srcSet={file.preview.srcSet ?? undefined}
          alt={label}
          className="h-10 w-16 shrink-0 rounded-(--cms-thumb-radius) object-cover"
        />
      )}
      <Text type="body" className="leading-normal">
        {toMediaDetails(file)}
      </Text>
    </HStack>
  )
}

/** What publishing a replaced file changes (PubblicaMedia): the file only. */
export function MediaChangePanel({
  media,
  onClose,
}: {
  media: PendingMedia
  onClose: () => void
}) {
  const places = [...toUsagePlaces(media.usages).values()]
  return (
    <CmsPanel
      isOpen
      itemKey={toMediaId(media)}
      title={media.fileName}
      description={COPY.replacedFile}
      badge={<Token color="blue" label={COPY.isChanged} size="sm" />}
      footer={
        <Button
          size="lg"
          variant="primary"
          label={COPY.openMedia}
          href="/cms/media"
          className="flex-1"
        />
      }
      onClose={onClose}
    >
      <VStack className="shrink-0 gap-4.5">
        <Heading level={3}>{DIFF_COPY.title}</Heading>
        <VStack gap={2}>
          <HStack justify="between" align="center" className="gap-2.5">
            <Text type="label" size="sm" weight="semibold">
              {COPY.file}
            </Text>
            <Text type="body" size="xsm" color="secondary">
              {COPY.allLocales}
            </Text>
          </HStack>
          <FileSide
            sign="−"
            name={DIFF_COPY.before}
            label={COPY.fileBefore}
            file={media.from}
            className="bg-error-muted/60"
          />
          <FileSide
            sign="+"
            name={DIFF_COPY.after}
            label={COPY.fileAfter}
            file={media.to}
            className="bg-success-muted/70"
          />
        </VStack>
        <Text type="supporting" size="xsm" color="secondary" as="p">
          {COPY.fileStays(places.length === 0 ? null : places.join(', '))}
        </Text>
      </VStack>
    </CmsPanel>
  )
}
