import { Button } from '@astryxdesign/core/Button'
import { useState } from 'react'

import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import {
  ManualCountPanel,
  type ManualCountPanelProps,
} from './manual-count-panel'
import { NewSourcePanel, type NewSourcePanelProps } from './new-source-panel'
import { SourcePanel } from './source-panel'
import { SourcesList } from './sources-list'
import { SOURCES_MESSAGES } from './sources-messages'
import { SourcesSettings, type SourcesSettingsProps } from './sources-settings'
import type { SourcesOverview } from './to-source-row-view'
import { useKeptDrafts } from './use-kept-drafts'

export interface SourcesPageProps {
  overview: SourcesOverview
  onRefreshNow: () => Promise<void>
  onCreateMetric: NewSourcePanelProps['onCreateMetric']
  onRecordManualCount: ManualCountPanelProps['onRecordManualCount']
  onChooseLargeNumberStyle: SourcesSettingsProps['onChooseLargeNumberStyle']
}

/** Which panel is beside the list. */
type OpenPanel =
  { kind: 'closed' } | { kind: 'source'; key: string } | { kind: 'new-source' }

const CLOSED: OpenPanel = { kind: 'closed' }

/**
 * CMS Fonti (boards `Fonti*`): every metric with its source and status,
 * "Aggiorna ora", "Nuova fonte", manual counts and how figures are rounded.
 * It renders data it is given; `cms-sources-page.tsx` wires the Convex
 * functions.
 */
export function SourcesPage({
  overview,
  onRefreshNow,
  onCreateMetric,
  onRecordManualCount,
  onChooseLargeNumberStyle,
}: SourcesPageProps) {
  const [openPanel, setOpenPanel] = useState(CLOSED)
  const { keptCounts, keptForm, keepCount, keepForm } = useKeptDrafts()
  const [hasRefreshFailed, setHasRefreshFailed] = useState(false)
  const openRow =
    openPanel.kind === 'source'
      ? overview.metrics.find(({ key }) => key === openPanel.key)
      : undefined
  const close = () => {
    setOpenPanel(CLOSED)
  }

  const refreshNow = async () => {
    setHasRefreshFailed(false)
    await onRefreshNow().catch(() => {
      setHasRefreshFailed(true)
    })
  }

  return (
    <>
      <CmsPageHeader
        title={SOURCES_MESSAGES.title}
        description={SOURCES_MESSAGES.intro}
        actions={
          <>
            <Button
              label={SOURCES_MESSAGES.refreshNow}
              clickAction={refreshNow}
            />
            <Button
              label={SOURCES_MESSAGES.newSource}
              icon={<CmsIcon name="plus" />}
              variant="primary"
              onClick={() => {
                setOpenPanel({ kind: 'new-source' })
              }}
            />
          </>
        }
      />
      {hasRefreshFailed && (
        <CmsNotice tone="err" lead={SOURCES_MESSAGES.refreshFailed} />
      )}
      <SourcesList
        rows={overview.metrics}
        selectedKey={openRow?.key ?? null}
        onOpen={(key) => {
          setOpenPanel({ kind: 'source', key })
        }}
      />
      <SourcesSettings
        isGithubTokenSet={overview.isGithubTokenSet}
        largeNumberStyle={overview.largeNumberStyle}
        onChooseLargeNumberStyle={onChooseLargeNumberStyle}
      />
      {openRow?.source.kind === 'manual' && (
        <ManualCountPanel
          key={openRow.key}
          row={openRow}
          keptCount={keptCounts[openRow.key]}
          onKeepCount={(count) => {
            keepCount(openRow.key, count)
          }}
          onClose={close}
          onRecordManualCount={onRecordManualCount}
        />
      )}
      {openRow !== undefined && openRow.source.kind !== 'manual' && (
        <SourcePanel key={openRow.key} row={openRow} onClose={close} />
      )}
      {openPanel.kind === 'new-source' && (
        <NewSourcePanel
          keptForm={keptForm}
          onKeepForm={keepForm}
          onClose={close}
          onCreateMetric={onCreateMetric}
        />
      )}
    </>
  )
}
