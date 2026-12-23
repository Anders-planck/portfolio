import { Grid } from '@astryxdesign/core/Grid'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProfileContent } from '../../entities/profile/profile-draft'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { FieldHint } from '../../shared/ui/field-hint'
import { type MetricDisplays, ProfileStatsEditor } from './profile-stats-editor'

const HEADER_COPY = CMS_PERCORSO_MESSAGES.header
const INDEX_FIELDS = [
  ['openingIndexLabel', 'percorsoOpeningIndexLabel'],
  ['closingIndexLabel', 'percorsoClosingIndexLabel'],
] as const

/** The header of Percorso, in the Profile: its heading, lead and stats. */
export function ProfilePercorsoSection({
  content,
  maxStats,
  metricDisplays,
  onContentChange,
}: {
  content: Pick<
    ProfileContent,
    | 'percorsoTitle'
    | 'percorsoLead'
    | 'percorsoOpeningIndexLabel'
    | 'percorsoClosingIndexLabel'
    | 'stats'
  >
  maxStats: number
  metricDisplays: MetricDisplays
  onContentChange: (edit: Partial<ProfileContent>) => void
}) {
  return (
    <>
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
      <Grid columns={2} gap={3} className="grid-cols-2">
        {INDEX_FIELDS.map(([label, field]) => (
          <FieldHint key={field} hint={HEADER_COPY.emptyIndexHint}>
            {(hintId) => (
              <TextInput
                aria-describedby={hintId}
                label={HEADER_COPY.fields[label]}
                value={content[field]}
                onChange={(value) => {
                  onContentChange({ [field]: value })
                }}
              />
            )}
          </FieldHint>
        ))}
      </Grid>
      <ProfileStatsEditor
        stats={content.stats}
        maxStats={maxStats}
        metricDisplays={metricDisplays}
        onChange={(stats) => {
          onContentChange({ stats })
        }}
      />
    </>
  )
}
