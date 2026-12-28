import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { Token } from '@astryxdesign/core/Token'
import { useQuery } from '@tanstack/react-query'

import { projectChecksQueryOptions } from '../../entities/project/project-draft'
import {
  PublishBlockedNotice,
  toBlocksBeside,
} from '../../entities/release/publish-blocked-notice'
import {
  PublishOutcomeBanner,
  type PublishState,
} from '../../entities/release/publish-outcome-banner'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import type { ProjectSection } from '../../widgets/project-editor/to-project-sections'
import { CheckList, PassedIcon } from './check-list'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor
const COPY = EDITOR_COPY.checks

function toSummary(blocks: number, warnings: number): string {
  if (blocks > 0) {
    const counted = COPY.blocks(blocks)
    return warnings === 0 ? counted : `${counted}, ${COPY.warnings(warnings)}`
  }
  if (warnings === 0) {
    return COPY.clean
  }
  const counted = COPY.warnings(warnings)
  return `${counted.charAt(0).toUpperCase()}${counted.slice(1)}, ${COPY.noBlocks}`
}

function toBadge(blocks: number, warnings: number) {
  if (blocks > 0) {
    return <Token color="red" label={COPY.blockBadge(blocks)} />
  }
  return warnings > 0 ? (
    <Token color="yellow" label={COPY.warnBadge(warnings)} />
  ) : undefined
}

/** The editor's last section: what the rules say and publishing the project. */
/** The green sign only once the checks have answered and passed. */
function toChecksMark(isRead: boolean, count: number, tone: 'block' | 'warn') {
  if (count > 0) {
    return <CmsToneIcon tone={tone} />
  }
  return isRead ? <PassedIcon /> : '…'
}

export function useChecksSection({
  projectKey,
  locale,
  onReachField,
  isPublishDisabled,
  onPublish,
  publishState,
}: {
  projectKey: string
  locale: Locale
  onReachField: (field: string) => void
  isPublishDisabled: boolean
  onPublish: () => Promise<void>
  /** The last publish, while the panel covers the page. */
  publishState: PublishState
}): ProjectSection {
  const checks = useQuery(projectChecksQueryOptions(projectKey))
  const findings = checks.data ?? []
  const blocks = findings.filter(({ severity }) => severity === 'block').length
  const warnings = findings.length - blocks
  const tone = blocks > 0 ? 'block' : 'warn'
  const blocksBeside = toBlocksBeside(publishState, findings)
  const isBlocked =
    publishState.kind === 'answered' &&
    publishState.outcome.status === 'blocked'
  // `flex-1` widens it in the footer's row; in a column it would take its height.
  const toPublishButton = (className?: string) => (
    <Button
      size="lg"
      variant="primary"
      className={className}
      label={EDITOR_COPY.publishProject}
      isDisabled={isPublishDisabled}
      clickAction={onPublish}
    />
  )
  return {
    id: 'checks',
    mark: toChecksMark(checks.isSuccess, findings.length, tone),
    title: COPY.title,
    step: COPY.title,
    summary: checks.isError
      ? EDITOR_COPY.checksFailed
      : checks.isSuccess
        ? toSummary(blocks, warnings)
        : COPY.loading,
    description: COPY.description,
    panelBadge: toBadge(blocks, warnings),
    fields: (
      <>
        {checks.isError && (
          <CmsNotice tone="err">{EDITOR_COPY.checksFailed}</CmsNotice>
        )}
        {checks.isSuccess && (
          <CheckList
            findings={findings}
            locale={locale}
            onReachField={onReachField}
          />
        )}
        {!isBlocked && <PublishOutcomeBanner publishState={publishState} />}
      </>
    ),
    // A block is said beside the button that was pressed (ProgettoBloccato).
    footer:
      blocksBeside.length > 0 ? (
        <VStack gap={2} className="flex-1">
          <PublishBlockedNotice blocks={blocksBeside} />
          {toPublishButton()}
        </VStack>
      ) : (
        toPublishButton('flex-1')
      ),
  }
}
