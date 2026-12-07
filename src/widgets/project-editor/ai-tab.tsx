import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Section } from '@astryxdesign/core/Section'
import { TextArea } from '@astryxdesign/core/TextArea'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/**
 * AI: where AI is in the product and where it is in the work. The publish
 * rules read both (a project without them is flagged), and a reserved
 * project keeps the product part off the site.
 */
export function AiTab({ content, onContentChange }: ProjectTabProps) {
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
        <TextArea
          label={FIELD_COPY.aiDev}
          value={content.aiDev}
          rows={6}
          onChange={(aiDev) => {
            onContentChange({ aiDev })
          }}
        />
      </FormLayout>
    </Section>
  )
}
