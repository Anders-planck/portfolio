import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Stack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useCallback, useId, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import {
  type EditableMilestoneDraft,
  milestoneDraftQueryOptions,
  type MilestoneEdit,
  toDraftEditFromMilestoneEdit,
} from '../../entities/milestone/milestone-draft'
import {
  toFaceNumberOfPosition,
  toFaceReassignments,
} from '../../entities/milestone/to-face-reassignments'
import {
  milestoneListQueryOptions,
  type MilestoneRow,
  type PercorsoEditorLimits,
} from '../../entities/percorso/percorso-query-options'
import { MilestoneEditor } from '../../features/milestone-editor/milestone-editor'
import { MilestoneList } from '../../features/milestone-editor/milestone-list'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const MILESTONES_COPY = CMS_PERCORSO_MESSAGES.milestones
const EDITOR_COPY = CMS_PERCORSO_MESSAGES.editor

/** A key for a new step: the anchor kind of keys the store accepts. */
function toNewMilestoneKey() {
  return `tappa-${crypto.randomUUID().slice(0, 8)}`
}

/**
 * The steps of Percorso in the Profile page: the list in face order, with
 * keyboard moves and "add", and the editor of the step being opened.
 */
export function CmsMilestonesSection({
  limits,
}: {
  limits: PercorsoEditorLimits
}) {
  const rows = useQuery(milestoneListQueryOptions())
  const saveDraft = useMutation(api.content.saveDraft)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [failure, setFailure] = useState<string | null>(null)

  const moveMilestone = async (
    list: readonly MilestoneRow[],
    rowIndex: number,
    step: -1 | 1,
  ) => {
    const reassignments = toFaceReassignments(list, rowIndex, step)
    const moved = list[rowIndex]
    const target = reassignments.find(({ key }) => key === moved?.key)
    if (moved === undefined || target === undefined) {
      return
    }
    setFailure(null)
    // The open editor holds the old face: close it, the list is the truth.
    setSelectedKey(null)
    try {
      for (const { key, faceNumber } of reassignments) {
        await saveDraft({
          edit: { collection: 'milestone', key, fields: { faceNumber } },
        })
      }
      setAnnouncement(
        MILESTONES_COPY.moved(
          moved.title === '' ? MILESTONES_COPY.untitled : moved.title,
          String(target.faceNumber),
        ),
      )
    } catch {
      setFailure(MILESTONES_COPY.reorderFailed)
    }
  }

  const addMilestone = async (count: number) => {
    setFailure(null)
    const key = toNewMilestoneKey()
    try {
      await saveDraft({
        edit: {
          collection: 'milestone',
          key,
          fields: { faceNumber: toFaceNumberOfPosition(count) },
        },
      })
      setSelectedKey(key)
    } catch {
      setFailure(MILESTONES_COPY.addFailed)
    }
  }

  return (
    <Section>
      <VStack gap={4}>
        <Heading level={2}>{MILESTONES_COPY.section}</Heading>
        <Text type="supporting">{MILESTONES_COPY.description}</Text>
        {rows.isPending && (
          <Text type="body" role="status">
            {MILESTONES_COPY.loading}
          </Text>
        )}
        {rows.isError && (
          <Banner status="error" title={MILESTONES_COPY.errorTitle} />
        )}
        {failure !== null && <Banner status="error" title={failure} />}
        {rows.isSuccess && (
          <MilestoneList
            rows={rows.data}
            selectedKey={selectedKey}
            canAdd={rows.data.length < limits.maxMilestones}
            announcement={announcement}
            onSelect={setSelectedKey}
            onMove={(rowIndex, step) => {
              void moveMilestone(rows.data, rowIndex, step)
            }}
            onAdd={() => {
              void addMilestone(rows.data.length)
            }}
          />
        )}
        {selectedKey !== null && (
          <MilestoneWorkspace
            key={selectedKey}
            milestoneKey={selectedKey}
            limits={limits}
            onClose={() => {
              setSelectedKey(null)
            }}
          />
        )}
      </VStack>
    </Section>
  )
}

/** One step opened for editing, with its own locale. */
function MilestoneWorkspace({
  milestoneKey,
  limits,
  onClose,
}: {
  milestoneKey: string
  limits: PercorsoEditorLimits
  onClose: () => void
}) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const draft = useQuery(milestoneDraftQueryOptions(milestoneKey, locale))
  const headingId = useId()

  return (
    <Stack as="section" gap={4} aria-labelledby={headingId}>
      <Heading level={3} id={headingId}>
        {MILESTONES_COPY.editing(
          draft.isSuccess && draft.data.content.title !== ''
            ? draft.data.content.title
            : MILESTONES_COPY.untitled,
        )}
      </Heading>
      {draft.isPending && (
        <Text type="body" role="status">
          {EDITOR_COPY.loading}
        </Text>
      )}
      {draft.isError && (
        <Banner status="error" title={EDITOR_COPY.errorTitle} />
      )}
      {draft.isSuccess && (
        // Keyed by locale: each locale opens with its own saved values.
        <MilestoneDraftWorkspace
          key={locale}
          milestoneKey={milestoneKey}
          draft={draft.data}
          locale={locale}
          limits={limits}
          onLocaleChange={setLocale}
        />
      )}
      <Button label={MILESTONES_COPY.close} onClick={onClose} />
    </Stack>
  )
}

/** The editor of one step in one locale with its autosave and publish. */
function MilestoneDraftWorkspace({
  milestoneKey,
  draft,
  locale,
  limits,
  onLocaleChange,
}: {
  milestoneKey: string
  draft: EditableMilestoneDraft
  locale: Locale
  limits: PercorsoEditorLimits
  onLocaleChange: (locale: Locale) => void
}) {
  const toDraftEdit = useCallback(
    (edit: MilestoneEdit, editLocale: Locale) =>
      toDraftEditFromMilestoneEdit(milestoneKey, edit, editLocale),
    [milestoneKey],
  )
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEdit,
  )

  return (
    <VStack gap={6}>
      <DraftToolbar
        document={{ collection: 'milestone', key: milestoneKey }}
        locale={locale}
        revision={draft.revision}
        saveState={saveState}
        onLocaleChange={onLocaleChange}
        onRetry={retry}
      />
      <MilestoneEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        limits={limits}
        onEdit={queueEdit}
      />
    </VStack>
  )
}
