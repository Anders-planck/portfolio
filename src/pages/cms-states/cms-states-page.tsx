import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { ReactNode } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import type { SaveState } from '../../entities/draft/use-draft-autosave'
import { CMS_STATES_MESSAGES as COPY } from '../../shared/i18n/cms-states-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice, type CmsNoticeProps } from '../../shared/ui/cms/cms-notice'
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
    <VStack className="gap-4.5">
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      <Grid columns={{ minWidth: 340 }} rowGap={6} columnGap={5}>
        <Section title={COPY.save}>
          {SAVE_STATES.map((saveState, index) => (
            <HStack
              key={index}
              align="center"
              className="border-border min-h-11 rounded-md border px-3.5 py-2.25"
            >
              <SaveStatus isRow saveState={saveState} onRetry={keep} />
            </HStack>
          ))}
        </Section>
        <PublishStates />
        <PreviewStates />
        <AiStates />
        <Section title={COPY.loading}>
          <CmsLoading />
          <Message tone="err" {...COPY.unreachable} />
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
    </VStack>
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

function Message({
  lead,
  rest,
  ...notice
}: Omit<CmsNoticeProps, 'children'> & { lead: string; rest?: string }) {
  return (
    <CmsNotice isTopAligned {...notice}>
      <Text type="body" weight="semibold" color="inherit">
        {lead}
      </Text>
      {rest !== undefined && ` ${rest}`}
    </CmsNotice>
  )
}

function PublishStates() {
  return (
    <Section title={COPY.publish}>
      <Message tone="ok" lead={COPY.published} />
      <Message tone="info" icon="clock" lead={COPY.scheduled} />
      <Message {...COPY.stale} />
      <Message tone="err" {...COPY.blocked} />
      <Message tone="err" {...COPY.unconfirmed} />
    </Section>
  )
}

function PreviewStates() {
  return (
    <Section title={COPY.preview}>
      <Message
        tone="info"
        icon="external"
        lead={COPY.previewLink.lead}
        rest={COPY.previewLink.rest}
        action={
          <Link
            href="#"
            color="inherit"
            weight="semibold"
            hasUnderline
            className="-my-3.5 py-3.5"
          >
            {COPY.previewLink.open}
          </Link>
        }
      />
      <Message tone="err" {...COPY.previewFailed} />
    </Section>
  )
}

function AiStates() {
  return (
    <Section title={COPY.ai}>
      <VStack className="bg-muted gap-2.5 rounded-lg p-4" align="start">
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
      </VStack>
      <VStack className="bg-muted gap-2.5 rounded-lg p-4">
        <TextArea label={COPY.rejectReason} value="" rows={2} onChange={keep} />
        <HStack gap={2} wrap="wrap">
          <Button size="sm" variant="primary" label={COPY.reject} />
          <Button size="sm" variant="ghost" label={COPY.keep} />
        </HStack>
      </VStack>
      <Message {...COPY.budget} />
      <Message tone="info" {...COPY.off} />
    </Section>
  )
}
