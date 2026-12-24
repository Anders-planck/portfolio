import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { ReactNode } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import type { SaveState } from '../../entities/draft/use-draft-autosave'
import { CMS_STATES_MESSAGES as COPY } from '../../shared/i18n/cms-states-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice, CmsNoticeLink } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty, CmsLoading } from '../../shared/ui/cms/cms-states'

const SAVE_STATES: SaveState[] = [
  { kind: 'unsaved' },
  { kind: 'saving' },
  { kind: 'saved', savedAt: new Date(2026, 0, 1, 14, 32).getTime() },
  { kind: 'failed' },
  { kind: 'saved', savedAt: null },
]

const keep = () => undefined

/** The reference page of the states every CMS screen shares. */
export function CmsStatesPage() {
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      <Grid
        rowGap={6}
        columnGap={5}
        className="grid-cols-(--cms-states-columns)"
      >
        <Section title={COPY.save}>
          {SAVE_STATES.map((saveState, index) => (
            <HStack
              key={index}
              align="center"
              className="border-border min-h-11 rounded-md border px-3.5 py-2.25"
            >
              <SaveStatus look="row" saveState={saveState} onRetry={keep} />
            </HStack>
          ))}
        </Section>
        <PublishStates />
        <PreviewStates />
        <AiStates />
        <Section title={COPY.loading}>
          <CmsLoading />
          <CmsNotice isTopAligned tone="err" lead={COPY.unreachable.lead}>
            {COPY.unreachable.rest}
          </CmsNotice>
        </Section>
        <Section title={COPY.empty}>
          <CmsEmpty
            title={COPY.emptyProjects.title}
            description={COPY.emptyProjects.description}
            action={
              <Button
                variant="primary"
                icon={<CmsIcon name="plus" />}
                label={COPY.emptyProjects.action}
              />
            }
          />
          <CmsEmpty title={COPY.emptyFilter} />
        </Section>
      </Grid>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <VStack as="section" gap={3} className="min-w-0">
      <Heading level={3} accessibilityLevel={2}>
        {title}
      </Heading>
      <VStack gap={2}>{children}</VStack>
    </VStack>
  )
}

function PublishStates() {
  return (
    <Section title={COPY.publish}>
      <CmsNotice isTopAligned tone="ok" lead={COPY.published} />
      <CmsNotice isTopAligned tone="info" icon="clock" lead={COPY.scheduled} />
      <CmsNotice isTopAligned lead={COPY.stale.lead}>
        {COPY.stale.rest}
      </CmsNotice>
      <CmsNotice isTopAligned tone="err" lead={COPY.blocked.lead}>
        {COPY.blocked.rest}
      </CmsNotice>
      <CmsNotice isTopAligned tone="err" lead={COPY.unconfirmed.lead}>
        {COPY.unconfirmed.rest}
      </CmsNotice>
    </Section>
  )
}

function PreviewStates() {
  return (
    <Section title={COPY.preview}>
      <CmsNotice
        isTopAligned
        tone="info"
        icon="external"
        lead={COPY.previewLink.lead}
        action={<CmsNoticeLink href="#">{COPY.previewLink.open}</CmsNoticeLink>}
      >
        {COPY.previewLink.rest}
      </CmsNotice>
      <CmsNotice isTopAligned tone="err" lead={COPY.previewFailed.lead}>
        {COPY.previewFailed.rest}
      </CmsNotice>
    </Section>
  )
}

function AiStates() {
  return (
    <Section title={COPY.ai}>
      <CmsBox>
        <Text type="body" weight="semibold">
          {COPY.writing}
        </Text>
        <ProgressBar
          label={COPY.writing}
          isLabelHidden
          value={45}
          className="w-full"
        />
        <Button size="sm" label={COPY.cancel} className="bg-surface" />
      </CmsBox>
      <CmsBox>
        <VStack className="w-full">
          <TextArea
            label={COPY.rejectReason}
            value=""
            rows={2}
            onChange={keep}
          />
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Button size="sm" variant="primary" label={COPY.reject} />
          <Button size="sm" variant="ghost" label={COPY.keep} />
        </HStack>
      </CmsBox>
      <CmsNotice isTopAligned lead={COPY.budget.lead}>
        {COPY.budget.rest}
      </CmsNotice>
      <CmsNotice isTopAligned tone="info" lead={COPY.off.lead}>
        {COPY.off.rest}
      </CmsNotice>
    </Section>
  )
}
