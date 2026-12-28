import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { type ComponentProps, useEffect, useState } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import { isSavedDraftUsable } from '../../entities/draft/use-draft-autosave'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import {
  PublishOutcomeBanner,
  type PublishState,
} from '../../entities/release/publish-outcome-banner'
import { LocaleSwitch } from '../../features/locale-switch/locale-switch'
import type { MissingNames } from '../../features/milestone-editor/milestone-editor'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { CMS_UI_MESSAGES } from '../../shared/ui/cms/cms-ui-messages'
import type { Removal } from '../../shared/ui/cms/use-removal'
import { MilestoneDraft } from './milestone-draft'
import { MilestoneFooter, type MilestoneSwaps } from './milestone-footer'
import { type SaveReport, useReportedSave } from './use-reported-save'
import { useStepPublishing } from './use-step-publishing'

const COPY = CMS_PERCORSO_MESSAGES.milestones

/** One step opened in the panel, with its own language. */
export function MilestoneWorkspace({
  milestoneKey,
  name,
  faceNumber,
  hasDraftChange,
  limits,
  swaps,
  report,
  onClose,
  keptTexts,
  onSaveLost,
  removal,
}: {
  /** The way to delete the step; its confirmation takes the panel's place. */
  removal: Pick<Removal, 'removal' | 'removeButton' | 'ask'>
  keptTexts: ComponentProps<typeof MilestoneDraft>['keptTexts']
  onSaveLost: (milestoneKey: string) => void
  milestoneKey: string
  /** The step as the list names it, until its draft is read. */
  name: string
  faceNumber: number | undefined
  hasDraftChange: boolean
  limits: PercorsoEditorLimits
  swaps: MilestoneSwaps
  /** Where the step's saving is shown and waited for. */
  report: SaveReport
  onClose: () => void
}) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const [typedTitle, setTypedTitle] = useState<string | null>(null)
  const { saveState, retry, report: ownReport } = useReportedSave()
  const isSaved = saveState === null || isSavedDraftUsable(saveState)
  const step = useStepPublishing(milestoneKey, locale, isSaved)

  // The screen's save state and the swap follow the open step's.
  const { onSaveState, retryRef } = report
  useEffect(() => {
    retryRef.current = retry
    onSaveState(saveState)
    return () => {
      onSaveState(null)
    }
  }, [onSaveState, retryRef, retry, saveState])

  const title = typedTitle ?? step.draft.data?.content.title ?? name
  return (
    <CmsPanel
      isOpen={removal.removal === null}
      itemKey={milestoneKey}
      // The role without the company, as the boards head the panel.
      title={title === '' ? COPY.untitled : title.replace(/ · .*$/, '')}
      {...(faceNumber !== undefined && {
        description: COPY.panelDescription(String(faceNumber)),
      })}
      badge={
        hasDraftChange && (
          <Token color="blue" label={CMS_UI_MESSAGES.sectionChanged} />
        )
      }
      onClose={onClose}
      footer={
        <MilestoneFooter
          swaps={swaps}
          isSaved={isSaved}
          revision={step.revision}
          publish={step.publishDraft}
          blocks={step.blocks}
          removeRef={removal.removeButton}
          onRemove={removal.ask}
        />
      }
    >
      <HStack gap={2} align="center" wrap="wrap">
        <LocaleSwitch
          locale={locale}
          isDisabled={!isSaved}
          onChange={(value) => {
            setLocale(value)
            setTypedTitle(null)
          }}
        />
        {step.preview.button}
      </HStack>
      {step.preview.notice}
      {saveState !== null && saveState.kind !== 'saved' && (
        <SaveStatus saveState={saveState} onRetry={retry} />
      )}
      {!isSaved && (
        <Text type="supporting" size="xsm" color="secondary">
          {CMS_PERCORSO_MESSAGES.milestones.waitForSave}
        </Text>
      )}
      <MilestoneDraft
        milestoneKey={milestoneKey}
        draft={step.draft}
        locale={locale}
        limits={limits}
        report={ownReport}
        onTitleChange={setTypedTitle}
        keptTexts={keptTexts}
        onSaveLost={onSaveLost}
        missing={toMissingNames(step.blocks, locale)}
      />
      <StepOutcome publishState={step.publishState} />
    </CmsPanel>
  )
}

/** The step's last publish; a block is said beside the button instead. */
function StepOutcome({ publishState }: { publishState: PublishState }) {
  const isBlocked =
    publishState.kind === 'answered' &&
    publishState.outcome.status === 'blocked'
  return isBlocked ? null : <PublishOutcomeBanner publishState={publishState} />
}

/** The step's names its blocks say are missing in `locale`, by field. */
function toMissingNames(
  blocks: ReturnType<typeof useStepPublishing>['blocks'],
  locale: Locale,
): MissingNames {
  const missing: Readonly<Record<string, string>> =
    CMS_MESSAGES.checks.milestoneMissing
  return Object.fromEntries(
    blocks
      .filter(
        (block) => block.rule === 'milestone-name' && block.locale === locale,
      )
      .flatMap(({ field }) =>
        missing[field] === undefined ? [] : [[field, `${missing[field]}.`]],
      ),
  )
}
