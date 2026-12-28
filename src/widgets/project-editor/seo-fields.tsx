import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { MESSAGES_IT } from '../../shared/i18n/messages-it'
import { isSlug } from '../../shared/router/is-slug'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CheckedTextInput } from './checked-text-input'
import { toPreviewText } from './metric-text'
import { SEO_DESCRIPTION_MODES, SEO_TITLE_MODES } from './project-assist-modes'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields
const FINDING_COPY = CMS_MESSAGES.checks.findings

/** Which page the editor is editing. */
export interface PageAddress {
  projectKey: string
  locale: Locale
}

/** The page as a search engine would list it. */
function SearchSnippet({
  content,
  metricChoices,
  projectKey,
  locale,
}: ProjectTabProps & PageAddress) {
  const path = [
    FIELD_COPY.seoSite,
    ...(locale === DEFAULT_LOCALE ? [] : [locale]),
    'lavori',
    content.seoSlug === '' ? projectKey : content.seoSlug,
  ]
  const title = content.seoTitle === '' ? content.title : content.seoTitle
  return (
    <CmsBox>
      <VStack gap={1} width="100%">
        <Text type="supporting" size="xsm" color="secondary">
          {path.join(' › ')}
        </Text>
        <Text
          type="large"
          weight="normal"
          className="text-serp-title text-serp leading-figure"
        >
          {`${toPreviewText(title, metricChoices)} · ${MESSAGES_IT.site.name}`}
        </Text>
        <Text type="body" color="secondary">
          {toPreviewText(
            content.seoDescription === ''
              ? content.subtitle
              : content.seoDescription,
            metricChoices,
          )}
        </Text>
      </VStack>
    </CmsBox>
  )
}

/** SEO: the title and description search engines and link previews show. */
export function SeoFields({
  address,
  ...props
}: ProjectTabProps & { address: PageAddress }) {
  const { content, onContentChange, renderAssistant } = props
  return (
    <>
      <SearchSnippet {...props} {...address} />
      <TextInput
        label={FIELD_COPY.seoTitle}
        value={content.seoTitle}
        onChange={(seoTitle) => {
          onContentChange({ seoTitle })
        }}
      />
      {renderAssistant?.({
        field: 'seoTitle',
        modes: SEO_TITLE_MODES,
        currentText: content.seoTitle,
        onApply: (seoTitle) => {
          onContentChange({ seoTitle })
        },
      })}
      <TextArea
        label={FIELD_COPY.seoDescription}
        value={content.seoDescription}
        onChange={(seoDescription) => {
          onContentChange({ seoDescription })
        }}
      />
      {renderAssistant?.({
        field: 'seoDescription',
        modes: SEO_DESCRIPTION_MODES,
        hint: FIELD_COPY.seoAssist,
        currentText: content.seoDescription,
        onApply: (seoDescription) => {
          onContentChange({ seoDescription })
        },
      })}
      <CheckedTextInput
        {...props}
        field="seoSlug"
        label={FIELD_COPY.seoSlug}
        description={FIELD_COPY.seoSlugHelp}
        placeholder={address.projectKey}
        value={content.seoSlug}
        isAccepted={isSlug}
        refusal={FINDING_COPY['slug-address']}
        onAccept={(seoSlug) => {
          onContentChange({ seoSlug })
        }}
      />
    </>
  )
}
