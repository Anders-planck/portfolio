import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode, RefObject } from 'react'

import { formatNoteCount } from '../../entities/note/format-note-count'
import {
  type EditableNote,
  noteDraftQueryOptions,
  type NoteRow,
} from '../../entities/note/note-draft'
import { NoteOutlineList } from '../../entities/note/note-outline-list'
import { toLongDate, toNoteStatus } from '../../entities/note/note-status'
import { toPublicationLabel } from '../../entities/note/to-publication-label'
import { projectChoicesQueryOptions } from '../../entities/project/project-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { NoteLocaleBars } from './note-locale-bars'
import { toLocaleCodes, toRowTitle } from './notes-list'

const NOTES_COPY = CMS_MESSAGES.notes
const COPY = CMS_NOTE_MESSAGES.panel

/** One line of the panel's facts: what, then its value. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <HStack gap={3}>
      <VStack as="dt" className="w-32 shrink-0">
        <Text type="body" color="secondary">
          {label}
        </Text>
      </VStack>
      <VStack as="dd" className="m-0 min-w-0">
        <Text type="body" weight="medium">
          {children}
        </Text>
      </VStack>
    </HStack>
  )
}

/** The titles of the linked projects; a key with no project shows as is. */
function useProjectNames(keys: readonly string[]) {
  const projects = useQuery(projectChoicesQueryOptions())
  if (projects.isError) {
    return COPY.projectsFailed
  }
  if (keys.length === 0) {
    return COPY.none
  }
  return keys
    .map(
      (key) => projects.data?.find((entry) => entry.key === key)?.title ?? key,
    )
    .join(', ')
}

/** A note with text: address, length, languages and structure. */
function WrittenNote({ row, draft }: { row: NoteRow; draft: EditableNote }) {
  const projects = useProjectNames(draft.fields.linkedProjectKeys)
  const { slug } = draft.fields
  return (
    <>
      <VStack as="dl" gap={2} className="m-0">
        <Fact label={COPY.address}>
          <Text
            type="supporting"
            color="primary"
            weight="medium"
            display="block"
            className="font-mono"
          >
            {/* It wraps after the slash and at the slug's hyphens. */}
            {slug === '' ? (
              COPY.noAddress
            ) : (
              <>
                /note/
                <wbr />
                {slug}
              </>
            )}
          </Text>
        </Fact>
        <Fact label={COPY.length}>
          {NOTES_COPY.editor.readingSummary(
            formatNoteCount(draft.preview.readingMinutes, 'it'),
            formatNoteCount(draft.preview.wordCount, 'it'),
          )}
        </Fact>
        <Fact label={COPY.projects}>{projects}</Fact>
      </VStack>
      <NoteLocaleBars row={row} />
      <VStack gap={2}>
        <Text type="body" size="sm" weight="semibold">
          {NOTES_COPY.editor.structureSection}
        </Text>
        <NoteOutlineList outline={draft.preview.outline} />
      </VStack>
    </>
  )
}

/** A note with no text yet: what it has, and what will appear. */
function EmptyNote({ row, draft }: { row: NoteRow; draft: EditableNote }) {
  const projects = useProjectNames(draft.fields.linkedProjectKeys)
  return (
    <>
      <VStack as="dl" gap={2} className="m-0">
        <Fact label={COPY.topic}>{NOTES_COPY.topics[row.topic]}</Fact>
        <Fact label={COPY.languages}>
          {row.locales.length === 0 ? COPY.none : toLocaleCodes(row)}
        </Fact>
        <Fact label={COPY.projects}>{projects}</Fact>
      </VStack>
      <CmsBox>
        <VStack gap={3}>
          <Heading level={3}>{COPY.stillToWrite}</Heading>
          <Text type="body" color="secondary">
            {COPY.stillToWriteHint}
          </Text>
        </VStack>
      </CmsBox>
    </>
  )
}

/** Topic, then when it went or goes on the site. */
function toSubtitle({ topic, publication }: NoteRow) {
  const name = NOTES_COPY.topics[topic]
  if (publication.kind === 'draft') {
    return name
  }
  return publication.kind === 'published' &&
    publication.scheduledEditAt === null
    ? `${name} · ${toLongDate(publication.publishedAt)}`
    : `${name} · ${toPublicationLabel(publication)}`
}

/** One note opened from the list, and the way to its editor. */
export function NotePanel({
  row,
  isOpen = true,
  removeRef,
  onClose,
  onRemove,
}: {
  row: NoteRow
  /** False while the delete confirmation takes its place. */
  isOpen?: boolean
  removeRef?: RefObject<HTMLButtonElement | null>
  onClose: () => void
  onRemove: () => void
}) {
  const draft = useQuery(noteDraftQueryOptions(row.key, 'it'))
  const status = toNoteStatus(row.publication)
  const Body = row.readingMinutes === null ? EmptyNote : WrittenNote
  return (
    <CmsPanel
      isOpen={isOpen}
      itemKey={row.key}
      title={toRowTitle(row)}
      description={toSubtitle(row)}
      badge={<Token color={status.color} label={status.label} />}
      onClose={onClose}
      footer={
        <>
          <Button
            ref={removeRef ?? null}
            size="lg"
            label={COPY.remove}
            aria-label={COPY.removeFor(toRowTitle(row))}
            onClick={onRemove}
          />
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={COPY.openEditor}
            href={`${CMS_PATHNAME}/note/${row.key}`}
          />
        </>
      }
    >
      {draft.isError && (
        <CmsNotice tone="err">{NOTES_COPY.editor.errorTitle}</CmsNotice>
      )}
      {draft.isPending && <CmsLoading />}
      {draft.data && <Body row={row} draft={draft.data} />}
    </CmsPanel>
  )
}
