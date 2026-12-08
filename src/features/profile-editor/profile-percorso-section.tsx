import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProfileContent } from '../../entities/profile/profile-draft'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { ProfileStatsEditor } from './profile-stats-editor'

const HEADER_COPY = CMS_PERCORSO_MESSAGES.header

/** The header of Percorso, in the Profile: its heading, lead and stats. */
export function ProfilePercorsoSection({
  content,
  maxStats,
  onContentChange,
}: {
  content: Pick<ProfileContent, 'percorsoTitle' | 'percorsoLead' | 'stats'>
  maxStats: number
  onContentChange: (edit: Partial<ProfileContent>) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{HEADER_COPY.section}</Heading>
        <Text type="supporting">{HEADER_COPY.description}</Text>
        <TextInput
          label={HEADER_COPY.fields.percorsoTitle}
          value={content.percorsoTitle}
          onChange={(percorsoTitle) => {
            onContentChange({ percorsoTitle })
          }}
        />
        <TextArea
          label={HEADER_COPY.fields.percorsoLead}
          value={content.percorsoLead}
          onChange={(percorsoLead) => {
            onContentChange({ percorsoLead })
          }}
        />
        <ProfileStatsEditor
          stats={content.stats}
          maxStats={maxStats}
          onChange={(stats) => {
            onContentChange({ stats })
          }}
        />
      </FormLayout>
    </Section>
  )
}
