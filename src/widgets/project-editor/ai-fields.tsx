import { Grid } from '@astryxdesign/core/Grid'
import { Selector } from '@astryxdesign/core/Selector'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { AiSharePreview } from './ai-share-preview'
import { toAiShareFigures } from './metric-text'
import { PROSE_MODES } from './project-assist-modes'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** Astryx has no empty option value: this one stands for "no metric". */
const NO_METRIC = 'none'

const SHARE_FIELDS = [
  ['countMetricKey', FIELD_COPY.aiShareCount],
  ['totalMetricKey', FIELD_COPY.aiShareTotal],
] as const

/**
 * The share of work made with an agent: the two metrics it is computed from
 * and what they count (ADR 0004).
 */
function AiShareFields({
  fields,
  content,
  metricChoices,
  onFieldsChange,
  onContentChange,
}: ProjectTabProps) {
  const options = [
    { value: NO_METRIC, label: FIELD_COPY.noMetric },
    ...metricChoices.map(({ key, label, display }) => ({
      value: key,
      label: display === null ? label : `${label} · ${display}`,
    })),
  ]
  return (
    <>
      <Grid columns={2} gap={3}>
        {SHARE_FIELDS.map(([field, label]) => (
          <Selector
            key={field}
            label={label}
            options={options}
            value={fields.aiShare[field] || NO_METRIC}
            onChange={(value) => {
              onFieldsChange({
                aiShare: {
                  ...fields.aiShare,
                  [field]: value === NO_METRIC ? '' : value,
                },
              })
            }}
          />
        ))}
      </Grid>
      <TextInput
        label={FIELD_COPY.aiShareLabel}
        placeholder={FIELD_COPY.aiShareLabelHelp}
        value={content.aiShareLabel}
        onChange={(aiShareLabel) => {
          onContentChange({ aiShareLabel })
        }}
      />
      <AiSharePreview share={toAiShareFigures(fields.aiShare, metricChoices)} />
    </>
  )
}

/**
 * AI: where AI is in the work and where it is in the product. The publish
 * rules read both (a project without them is flagged), and a reserved
 * project keeps the product part off the site.
 */
export function AiFields(props: ProjectTabProps) {
  const { content, onContentChange, renderAssistant } = props
  return (
    <>
      <TextArea
        label={FIELD_COPY.aiDev}
        value={content.aiDev}
        rows={2}
        onChange={(aiDev) => {
          onContentChange({ aiDev })
        }}
      />
      {renderAssistant?.({
        field: 'aiDev',
        modes: PROSE_MODES,
        currentText: content.aiDev,
        onApply: (aiDev) => {
          onContentChange({ aiDev })
        },
      })}
      <TextArea
        label={FIELD_COPY.aiProduct}
        description={FIELD_COPY.aiProductHelp}
        value={content.aiProduct}
        rows={2}
        onChange={(aiProduct) => {
          onContentChange({ aiProduct })
        }}
      />
      {renderAssistant?.({
        field: 'aiProduct',
        modes: PROSE_MODES,
        currentText: content.aiProduct,
        onApply: (aiProduct) => {
          onContentChange({ aiProduct })
        },
      })}
      <AiShareFields {...props} />
    </>
  )
}
