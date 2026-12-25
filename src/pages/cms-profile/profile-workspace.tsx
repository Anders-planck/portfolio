import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Token } from '@astryxdesign/core/Token'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { mediaLibraryQueryOptions } from '../../entities/media/media-library-query-options'
import { METRICS_OVERVIEW_QUERY_OPTIONS } from '../../entities/metric/metrics-overview-query-options'
import {
  type EditableProfileDraft,
  toDraftEditFromProfileEdit,
} from '../../entities/profile/profile-draft'
import type { CvChoices } from '../../features/profile-editor/profile-cv-field'
import {
  ProfileSectionFields,
  type ProfileSectionId,
} from '../../features/profile-editor/profile-editor'
import { useProfileForm } from '../../features/profile-editor/use-profile-form'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsMark } from '../../shared/ui/cms/cms-mark'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { type SaveReport, useReportSave } from './use-reported-save'
import { useTitleFit } from './use-title-fit'

const COPY = CMS_MESSAGES.profile
const HEADER_COPY = CMS_PERCORSO_MESSAGES.header
/** Until it is measured, no line is marked: Controlli says if it never is. */
const fitsUnread = () => false

const PANELS: Record<ProfileSectionId, { title: string; description: string }> =
  {
    hero: { title: COPY.heroSection, description: COPY.heroDescription },
    contacts: {
      title: COPY.contactSection,
      description: COPY.contactDescription,
    },
    skills: { title: COPY.skillsSection, description: COPY.skillsDescription },
    header: {
      title: HEADER_COPY.row,
      description: HEADER_COPY.panelDescription,
    },
  }

/** The Profile's sections as rows, each with what it holds. */
function toSectionRows(
  fields: EditableProfileDraft['fields'],
  content: EditableProfileDraft['content'],
) {
  const contacts = [
    ...(fields.email === '' ? [] : [COPY.fields.email]),
    ...fields.links.map(({ label }) => label).filter((label) => label !== ''),
  ].join(', ')
  return [
    {
      id: 'hero',
      mark: 'Aa',
      summary: COPY.heroSummary(
        `${content.titleLine1} ${content.titleLine2}`.trim(),
        fields.isAvailable,
      ),
    },
    {
      id: 'contacts',
      mark: '@',
      summary: contacts === '' ? COPY.noContacts : contacts,
      badge:
        (fields.cvMediaId ?? null) === null ? (
          <Token color="yellow" label={COPY.noCv} />
        ) : undefined,
    },
    { id: 'skills', mark: '{ }', summary: COPY.skillsSummary },
  ] as const
}

/**
 * "Chi sei" and the panel of the Profile's parts in one locale, saved as
 * the owner types. Mounted again per locale.
 */
export function ProfileWorkspace({
  draft,
  locale,
  maxStats,
  openSection,
  onOpen,
  onClose,
  report,
  footer,
  notice,
}: {
  draft: EditableProfileDraft
  locale: Locale
  /** How many stats Percorso's header holds (the server's limit). */
  maxStats: number
  openSection: ProfileSectionId | null
  onOpen: (section: ProfileSectionId) => void
  onClose: () => void
  report: SaveReport
  /** The panel's button: publishing is the screen's, not one part's. */
  footer: ReactNode
  /** What the last publish or preview said, while the panel covers it. */
  notice: ReactNode
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromProfileEdit,
  )
  useReportSave(report, saveState, retry)
  const form = useProfileForm(
    draft.fields,
    draft.content,
    queueEdit,
    saveState.kind === 'saved',
  )
  const cvChoices = useCvChoices()
  const metricDisplays = useMetricDisplays()
  const titleFit = useTitleFit()
  const { fields, content } = form

  const rows = toSectionRows(fields, content)
  return (
    <VStack as="section" gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.whoSection}
      </Heading>
      <CmsList label={COPY.whoSection}>
        {rows.map((row) => (
          <CmsRow
            key={row.id}
            lead={<CmsMark mark={row.mark} />}
            title={PANELS[row.id].title}
            description={row.summary}
            end={'badge' in row ? row.badge : undefined}
            isSelected={openSection === row.id}
            onClick={() => {
              onOpen(row.id)
            }}
          />
        ))}
      </CmsList>
      {openSection !== null && (
        <CmsPanel
          isOpen
          itemKey={openSection}
          title={PANELS[openSection].title}
          description={PANELS[openSection].description}
          onClose={onClose}
          footer={footer}
        >
          {saveState.kind === 'saved' ? null : (
            <SaveStatus saveState={saveState} onRetry={retry} />
          )}
          <ProfileSectionFields
            section={openSection}
            form={form}
            cvChoices={cvChoices}
            maxStats={maxStats}
            metricDisplays={metricDisplays}
            isTitleLineTooWide={
              titleFit.kind === 'measured' ? titleFit.isTooWide : fitsUnread
            }
          />
          {notice}
        </CmsPanel>
      )}
    </VStack>
  )
}

/** The files in Media the CV can be, with the state of the Media read. */
function useCvChoices(): CvChoices {
  const library = useQuery(mediaLibraryQueryOptions())
  if (library.isError) {
    return { kind: 'failed' }
  }
  if (library.isPending) {
    return { kind: 'loading' }
  }
  return {
    kind: 'ready',
    choices: library.data.media
      .filter((entry) => entry.kind === 'file')
      .map(({ mediaId, fileName }) => ({ mediaId, fileName })),
  }
}

/** The figure each metric reads today; none while loading or unread. */
function useMetricDisplays() {
  const overview = useQuery(METRICS_OVERVIEW_QUERY_OPTIONS)
  return Object.fromEntries(
    (overview.data?.metrics ?? []).flatMap(({ key, display }) =>
      display === null ? [] : [[key, display] as const],
    ),
  )
}
