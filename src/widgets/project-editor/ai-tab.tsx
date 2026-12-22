import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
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
      label: display === null ? label : `${label} (${display})`,
    })),
  ]
  return (
    <>
      {SHARE_FIELDS.map(([field, label]) => (
        <Selector
          key={field}
          label={label}
          description={FIELD_COPY.aiShareHelp}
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
      <TextInput
        label={FIELD_COPY.aiShareLabel}
        description={FIELD_COPY.aiShareLabelHelp}
        value={content.aiShareLabel}
        onChange={(aiShareLabel) => {
          onContentChange({ aiShareLabel })
        }}
      />
    </>
  )
}

/**
 * AI: where AI is in the product and where it is in the work. The publish
 * rules read both (a project without them is flagged), and a reserved
 * project keeps the product part off the site.
 */
export function AiTab(props: ProjectTabProps) {
  const { content, onContentChange, renderAssistant } = props
  return (
    <Section>
      <FormLayout>
        <TextArea
          label={FIELD_COPY.aiProduct}
          description={FIELD_COPY.aiProductHelp}
          value={content.aiProduct}
          rows={6}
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
        <TextArea
          label={FIELD_COPY.aiDev}
          value={content.aiDev}
          rows={6}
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
      </FormLayout>
    </Section>
  )
}
