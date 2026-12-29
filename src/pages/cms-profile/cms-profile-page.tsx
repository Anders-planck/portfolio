import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { type ComponentProps, type ReactNode, useState } from 'react'

import { HeldTexts } from '../../entities/draft/held-texts'
import { SaveStatus } from '../../entities/draft/save-status'
import { isSavedDraftUsable } from '../../entities/draft/use-draft-autosave'
import { percorsoEditorLimitsQueryOptions } from '../../entities/percorso/percorso-query-options'
import { LocaleSwitch } from '../../features/locale-switch/locale-switch'
import type { ProfileSectionId } from '../../features/profile-editor/profile-editor'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsMark } from '../../shared/ui/cms/cms-mark'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { CmsMilestonesSection } from './cms-milestones-section'
import { ProfileChecksSection } from './profile-checks'
import {
  ProfilePublishFooter,
  useProfileBlocks,
} from './profile-publish-footer'
import { ProfilePublishOutcome } from './profile-publish-outcome'
import { ProfileWorkspace } from './profile-workspace'
import { useChangedSteps, useProfilePublishing } from './use-profile-publishing'
import { useReportedSave } from './use-reported-save'
import { useTitleTooWideBlocks } from './use-title-fit'

const COPY = CMS_MESSAGES.profile
const HEADER_COPY = CMS_PERCORSO_MESSAGES.header

/** What the panel shows: a part of the Profile, a step, or the checks. */
type OpenPanel =
  | { kind: 'section'; section: ProfileSectionId }
  | { kind: 'step'; key: string }
  | { kind: 'checks' }
  | null

/**
 * `/cms/profilo`: the Profile draft and the steps of Percorso as rows, one
 * open in the panel, saved as the owner types, and publish.
 */
export function CmsProfilePage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const [open, setOpen] = useState<OpenPanel>(null)
  const profile = useReportedSave()
  const step = useReportedSave()
  const titleBlocks = useTitleTooWideBlocks()
  const {
    draft,
    saveState,
    isSaved,
    preview,
    publishState,
    publishButtonProps,
  } = useProfilePublishing(locale, profile.saveState, titleBlocks)
  const blocks = useProfileBlocks(publishState)
  const notices = (
    <>
      {preview.notice}
      <ProfilePublishOutcome publishState={publishState} />
    </>
  )
  const close = () => {
    setOpen(null)
  }
  const openSection = open?.kind === 'section' ? open.section : null
  // The header speaks for what is being edited: the open step, else the Profile.
  // A save of the Profile still not through is never hidden by a saved step.
  const header =
    step.saveState !== null &&
    (step.saveState.kind !== 'saved' || saveState.kind === 'saved')
      ? { saveState: step.saveState, retry: step.retry }
      : { saveState, retry: profile.retry }
  return (
    // A refused email or link outlives the locale switch (same in every locale).
    <HeldTexts scope="shared">
      <ProfileHeader
        saveState={header.saveState}
        onRetry={header.retry}
        actions={
          <>
            <LocaleSwitch
              locale={locale}
              isDisabled={!isSaved}
              onChange={setLocale}
            />
            {/* Never cut: the header wraps "Pubblica" first. */}
            <HStack className="min-w-fit *:flex-1">{preview.button}</HStack>
            <HStack className="min-w-fit *:flex-1">
              <Button
                label={CMS_MESSAGES.publish.action}
                {...publishButtonProps}
              />
            </HStack>
          </>
        }
      />
      {openSection === null && notices}
      <ProfileParts
        draft={draft}
        locale={locale}
        openSection={openSection}
        onOpen={(section) => {
          setOpen({ kind: 'section', section })
        }}
        onClose={close}
        report={profile.report}
        publish={publishButtonProps}
        blocks={blocks}
        // A block is said beside the button that was pressed.
        notice={blocks.length > 0 ? preview.notice : notices}
      />
      <PercorsoPart
        open={open}
        onOpen={setOpen}
        report={step}
        isHeaderOpen={openSection === 'header'}
      />
      <ProfileChecksSection
        isOpen={open?.kind === 'checks'}
        onOpen={() => {
          setOpen({ kind: 'checks' })
        }}
        onClose={close}
        titleBlocks={titleBlocks}
      />
    </HeldTexts>
  )
}

/** The screen's name, what it feeds, the save state and the actions. */
function ProfileHeader({
  actions,
  ...status
}: { actions: ReactNode } & Pick<
  ComponentProps<typeof SaveStatus>,
  'saveState' | 'onRetry'
>) {
  return (
    <CmsPageHeader
      title={COPY.title}
      description={
        // One line of text, as the boards set it: the save state sits 3px
        // under its baseline, without a length of our own; wrapped, the 3px
        // stay in its height, as the boards' vertical-align keeps them.
        <>
          {`${COPY.description} · `}
          <Text
            type="body"
            size="sm"
            color="secondary"
            className="inline-block"
          >
            <HStack as="span" className="relative top-0.75 -mt-0.75 mb-0.75">
              <SaveStatus {...status} look="inline" />
            </HStack>
          </Text>
        </>
      }
      actions={actions}
    />
  )
}

/** "Chi sei" with its panel: the draft on the way, unread, or ready. */
function ProfileParts({
  draft,
  locale,
  publish,
  blocks,
  ...workspace
}: Omit<
  ComponentProps<typeof ProfileWorkspace>,
  'draft' | 'maxStats' | 'footer'
> & {
  draft: ReturnType<typeof useProfilePublishing>['draft']
  publish: ReturnType<typeof useProfilePublishing>['publishButtonProps']
  blocks: ReturnType<typeof useProfileBlocks>
}) {
  const limits = useQuery(percorsoEditorLimitsQueryOptions())
  // A later read that fails leaves the form, and what is typed in it.
  if (draft.data === undefined) {
    return draft.isError ? (
      <CmsNotice tone="err">{COPY.errorTitle}</CmsNotice>
    ) : (
      <CmsLoading />
    )
  }
  return (
    // Keyed by locale: each locale opens with its own saved values.
    <ProfileWorkspace
      key={locale}
      {...workspace}
      draft={draft.data}
      locale={locale}
      maxStats={limits.data?.maxStats ?? 0}
      footer={<ProfilePublishFooter blocks={blocks} {...publish} />}
    />
  )
}

/** Percorso under "Chi sei": its header row, then its steps. */
function PercorsoPart({
  open,
  onOpen,
  report,
  isHeaderOpen,
}: {
  open: OpenPanel
  onOpen: (open: OpenPanel) => void
  report: ReturnType<typeof useReportedSave>
  isHeaderOpen: boolean
}) {
  const changedSteps = useChangedSteps()
  return (
    <CmsMilestonesSection
      headerRow={
        <CmsRow
          lead={<CmsMark mark="H1" />}
          title={HEADER_COPY.row}
          description={HEADER_COPY.rowSummary}
          isSelected={isHeaderOpen}
          onClick={() => {
            onOpen({ kind: 'section', section: 'header' })
          }}
        />
      }
      openKey={open?.kind === 'step' ? open.key : null}
      onOpenChange={(key) => {
        onOpen(key === null ? null : { kind: 'step', key })
      }}
      changedKeys={changedSteps}
      isStepSaved={
        report.saveState === null || isSavedDraftUsable(report.saveState)
      }
      report={report.report}
    />
  )
}
