import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { useAnnounce } from '@astryxdesign/core/hooks'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { MediaEntry } from '../../entities/media/media-library-query-options'
import {
  toMediaDetails,
  toUsageView,
} from '../../entities/media/to-media-labels'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import {
  AltFields,
  type AltFieldsProps,
  findOverLimitLocale,
} from './media-alt-fields'
import { type MediaFileProps, MediaFileSection } from './media-file-section'
import { toAltStatus } from './to-media-row-view'

const COPY = CMS_MEDIA_MESSAGES.panel

export interface MediaPanelProps extends AltFieldsProps {
  onClose: () => void
  file: MediaFileProps
}

function toBadge(entry: MediaEntry) {
  if (entry.kind === 'file') {
    return { color: 'default', label: CMS_MEDIA_MESSAGES.list.pdf } as const
  }
  const { tone } = toAltStatus(entry)
  if (tone === 'err') {
    return { color: 'red', label: COPY.missingBadge } as const
  }
  return tone === 'warn'
    ? ({ color: 'yellow', label: COPY.toReviewBadge } as const)
    : ({ color: 'green', label: COPY.completeBadge } as const)
}

function Preview({ entry }: { entry: MediaEntry }) {
  return (
    <Center className="bg-muted h-45 shrink-0 overflow-hidden rounded-lg">
      {entry.preview === null ? (
        <Text type="body" weight="semibold" color="secondary">
          {CMS_MEDIA_MESSAGES.list.pdf}
        </Text>
      ) : (
        // Its alt is what this panel writes; the title names the file.
        <img
          src={entry.preview.src}
          {...(entry.preview.srcSet === null
            ? {}
            : { srcSet: entry.preview.srcSet, sizes: '28rem' })}
          alt=""
          className="size-full object-contain"
        />
      )}
    </Center>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <VStack className="gap-2">
      <Text type="body" size="sm" weight="semibold">
        {title}
      </Text>
      {children}
    </VStack>
  )
}

function Usages({ usages }: { usages: MediaEntry['usages'] }) {
  return (
    <Section title={COPY.usagesTitle}>
      {usages.length === 0 ? (
        <Text
          type="body"
          size="sm"
          color="secondary"
          as="p"
          className="leading-normal"
        >
          {COPY.unused}
        </Text>
      ) : (
        <CmsList label={COPY.usagesTitle}>
          {usages.map((usage) => {
            const { name, detail } = toUsageView(usage)
            return (
              <HStack
                as="li"
                key={`${usage.collection} ${usage.key} ${usage.field} ${detail}`}
                align="center"
                justify="between"
                wrap="wrap"
                className="bg-surface min-h-11 gap-x-3.5 px-3.5 py-2"
              >
                <Text type="body" weight="semibold">
                  {name}
                </Text>
                <Text type="supporting" size="xsm" color="secondary">
                  {detail}
                </Text>
              </HStack>
            )
          })}
        </CmsList>
      )}
    </Section>
  )
}

/** The buttons at the foot: the note's code and the stored file. */
function PanelActions({ entry }: { entry: MediaEntry }) {
  const announce = useAnnounce()
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COPY.figureDirective(entry.mediaId))
      setCopyState('copied')
      announce(COPY.copied)
    } catch {
      setCopyState('failed')
      announce(COPY.copyFailed, 'assertive')
    }
  }
  const copyLabels = {
    idle: COPY.copy,
    copied: COPY.copied,
    failed: COPY.copy,
  }
  return (
    <VStack gap={2} className="w-full">
      {copyState === 'failed' && (
        <CmsNotice tone="err">{COPY.copyFailed}</CmsNotice>
      )}
      <HStack gap={2}>
        {entry.kind === 'image' && (
          <Button size="lg" label={copyLabels[copyState]} clickAction={copy} />
        )}
        {entry.url !== null && (
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={COPY.open}
            href={entry.url}
          />
        )}
      </HStack>
    </VStack>
  )
}

/**
 * One media opened from the list: its picture, the alt text of an image in
 * each language, where it is used, the code that puts it in a note, and its
 * file to replace or delete.
 */
export function MediaPanel({ onClose, file, ...fields }: MediaPanelProps) {
  const { entry } = fields
  return (
    <CmsPanel
      isOpen
      itemKey={entry.mediaId}
      title={entry.fileName}
      description={toMediaDetails(entry)}
      badge={
        <Token
          {...(findOverLimitLocale(fields) === undefined
            ? toBadge(entry)
            : ({ color: 'red', label: COPY.tooLongBadge } as const))}
        />
      }
      onClose={onClose}
      footer={<PanelActions key={entry.mediaId} entry={entry} />}
    >
      <Preview entry={entry} />
      {entry.kind === 'image' && <AltFields {...fields} />}
      <Usages usages={entry.usages} />
      {entry.kind === 'image' && (
        <Section title={COPY.figureTitle}>
          <Text
            type="code"
            className="bg-muted border-border-strong rounded-md border px-3 py-2 min-h-10 wrap-anywhere"
          >
            {COPY.figureDirective(entry.mediaId)}
          </Text>
        </Section>
      )}
      <MediaFileSection key={entry.mediaId} entry={entry} file={file} />
    </CmsPanel>
  )
}
