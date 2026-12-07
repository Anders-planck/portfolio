import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Section } from '@astryxdesign/core/Section'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** SEO: the title and description search engines and link previews show. */
export function SeoTab({ content, onContentChange }: ProjectTabProps) {
  return (
    <Section>
      <FormLayout>
        <Text type="supporting" color="secondary">
          {FIELD_COPY.seoHelp}
        </Text>
        <TextInput
          label={FIELD_COPY.seoTitle}
          value={content.seoTitle}
          onChange={(seoTitle) => {
            onContentChange({ seoTitle })
          }}
        />
        <TextArea
          label={FIELD_COPY.seoDescription}
          value={content.seoDescription}
          onChange={(seoDescription) => {
            onContentChange({ seoDescription })
          }}
        />
      </FormLayout>
    </Section>
  )
}
