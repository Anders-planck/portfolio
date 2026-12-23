import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useState } from 'react'

import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { SourceFacts } from './source-facts'
import { SOURCES_MESSAGES } from './sources-messages'
import {
  formatCmsDate,
  type SourceRow,
  toSourceRowViewFromRow,
} from './to-source-row-view'

export interface SourcePanelProps {
  row: SourceRow
  onClose: () => void
}

const { detail } = SOURCES_MESSAGES

export const SOURCE_BADGE_COLORS = {
  ok: 'green',
  warn: 'yellow',
  err: 'red',
  info: 'blue',
  muted: 'default',
} as const

/** While the source does not answer, the day of the value the site keeps. */
function toKeptValueFacts({ status, verifiedAt }: SourceRow) {
  return status.kind === 'failing' && verifiedAt !== null
    ? [{ term: detail.lastValue, value: formatCmsDate(verifiedAt) }]
    : []
}

/** A source that reads itself: where from, how often, and its text code. */
export function SourcePanel({ row, onClose }: SourcePanelProps) {
  const [copyMessage, setCopyMessage] = useState('')
  const view = toSourceRowViewFromRow(row)
  const reference = SOURCES_MESSAGES.reference(row.key)
  const notes = [
    view.status.detail === null
      ? detail.whenFailing
      : detail.failingNow(view.status.label, view.status.detail),
    ...(row.status.kind === 'awaiting-reading' ? [detail.neverAnswered] : []),
  ]
  return (
    <CmsPanel
      isOpen
      itemKey={row.key}
      title={view.value}
      description={row.label}
      badge={
        <Token
          label={view.status.badge}
          color={SOURCE_BADGE_COLORS[view.status.tone]}
        />
      }
      onClose={onClose}
      footer={
        <HStack className="w-full *:flex-1">
          <Button
            size="lg"
            variant="primary"
            label={detail.copy}
            clickAction={async () => {
              try {
                await navigator.clipboard.writeText(reference)
                setCopyMessage(detail.copied)
              } catch {
                setCopyMessage(detail.copyFailed)
              }
            }}
          />
        </HStack>
      }
    >
      <SourceFacts
        facts={[
          { term: detail.kind, value: view.kind },
          { term: detail.origin, value: view.origin, isCode: true },
          { term: detail.cadence, value: view.cadence },
          ...toKeptValueFacts(row),
          { term: detail.reference, value: reference, isCode: true },
        ]}
      />
      <CmsBox>
        <VStack className="w-full gap-3">
          <Heading level={3}>{detail.whenFailingTitle}</Heading>
          {notes.map((note) => (
            <Text
              key={note}
              color="secondary"
              as="p"
              className="leading-normal"
            >
              {note}
            </Text>
          ))}
        </VStack>
      </CmsBox>
      <Text
        type="supporting"
        role="status"
        color="secondary"
        className="empty:sr-only"
      >
        {copyMessage}
      </Text>
    </CmsPanel>
  )
}
