import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { VStack } from '@astryxdesign/core/VStack'
import type { ReactNode } from 'react'

import type {
  SeoPageKey,
  SiteSettingsContent,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { LabelField } from './label-field'
import type {
  BuiltInSeo,
  ImageChoices,
  SeoAssistRequest,
  SeoExamples,
} from './seo-types'
import { ASSISTED_PAGES } from './seo-types'
import { toSeoTitle } from './to-seo-title'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type Entry = SiteSettingsContent['seo'][SeoPageKey]

/** Where a template page's description comes from while none is written. */
const FROM_DOCUMENT: Partial<Record<SeoPageKey, string>> = {
  project: COPY.seoFromSubtitle,
  note: COPY.seoFromSummary,
}

/** The page as a search result would show it. */
function SearchResult({
  page,
  entry,
  builtInTitle,
  example,
}: {
  page: SeoPageKey
  entry: Entry
  builtInTitle: string
  example: string | undefined
}) {
  const written = entry.description.trim()
  const description = written === '' ? FROM_DOCUMENT[page] : written
  return (
    <CmsBox>
      <VStack gap={1}>
        <Text type="body" size="xsm" color="secondary">
          {COPY.seoBreadcrumb(COPY.seoPaths[page])}
        </Text>
        <Text
          type="large"
          weight="normal"
          className="text-serp-title text-serp leading-figure wrap-anywhere"
        >
          {toSeoTitle(entry.title, builtInTitle, example)}
        </Text>
        <Text
          type="body"
          size="base"
          color="secondary"
          className={
            description === undefined
              ? 'text-serp-warning wrap-anywhere'
              : 'wrap-anywhere'
          }
        >
          {description ?? COPY.seoNoDescription}
        </Text>
      </VStack>
    </CmsBox>
  )
}

function toTitleHint(
  length: number,
  isTemplate: boolean,
  limits: SiteSettingsLimits,
): string {
  const count = COPY.titleCount(length, limits.seoTitle)
  const advised =
    length > limits.advisedTitle
      ? `${count}, ${COPY.titleAdvised(limits.advisedTitle)}`
      : count
  return isTemplate ? `${COPY.seoTemplateHint} · ${advised}` : advised
}

function toDescriptionHint(
  length: number,
  page: SeoPageKey,
  limits: SiteSettingsLimits,
) {
  if (length > 0) {
    return COPY.descriptionCount(length, limits.advisedDescription)
  }
  return (
    FROM_DOCUMENT[page] ??
    COPY.descriptionEmpty(limits.seoDescription, limits.advisedDescription)
  )
}

/** The select's value for a page with no image of its own. */
const NO_IMAGE = 'none'

function ImageSelector({
  entry,
  imageChoices,
  onChange,
}: {
  entry: Entry
  imageChoices: ImageChoices
  onChange: (ogMediaId: string | null) => void
}) {
  const choices = imageChoices.kind === 'ready' ? imageChoices.choices : []
  const hasNone = imageChoices.kind === 'ready' && choices.length === 0
  return (
    <Selector
      label={COPY.seoImage}
      description={hasNone ? COPY.seoImageEmpty : COPY.seoImageHint}
      options={[
        {
          value: NO_IMAGE,
          label:
            imageChoices.kind === 'loading'
              ? COPY.seoImageLoading
              : COPY.seoImagePlaceholder,
        },
        ...choices.map(({ mediaId, fileName }) => ({
          value: mediaId,
          label: fileName,
        })),
      ]}
      value={entry.ogMediaId ?? NO_IMAGE}
      isDisabled={imageChoices.kind !== 'ready'}
      {...(imageChoices.kind === 'failed' && {
        disabledMessage: COPY.seoImageFailed,
      })}
      onChange={(value) => {
        onChange(value === NO_IMAGE ? null : value)
      }}
    />
  )
}

/**
 * One row of "SEO per pagina" being written, in the language being edited:
 * how search shows it, then title, description and Open Graph image, saved as
 * typed, with the assistant for the two texts.
 */
export function SeoPanelBody({
  page,
  entry,
  builtIn,
  examples,
  limits,
  imageChoices,
  renderAssistant,
  onChange,
}: {
  page: SeoPageKey
  entry: Entry
  builtIn: BuiltInSeo
  examples?: SeoExamples | undefined
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  renderAssistant?: ((request: SeoAssistRequest) => ReactNode) | undefined
  onChange: (edit: Partial<Entry>) => void
}) {
  const assist = (part: 'title' | 'description') =>
    ASSISTED_PAGES.includes(page) &&
    renderAssistant?.({
      page,
      part,
      currentText: entry[part],
      onApply: (text) => {
        onChange({ [part]: text })
      },
    })
  return (
    <VStack gap={4} className="gap-4.5">
      <SearchResult
        page={page}
        entry={entry}
        builtInTitle={builtIn[page].title}
        example={examples?.[page]}
      />
      <LabelField
        key={page}
        label={COPY.seoTitle}
        description={toTitleHint(
          (entry.title || builtIn[page].title).length,
          page === 'project' || page === 'note',
          limits,
        )}
        stored={entry.title}
        builtIn={builtIn[page].title}
        maxLength={limits.seoTitle}
        onChange={(title) => {
          onChange({ title })
        }}
      />
      {assist('title')}
      <TextArea
        label={COPY.seoDescription}
        description={toDescriptionHint(entry.description.length, page, limits)}
        value={entry.description}
        onChange={(description) => {
          onChange({
            description: description.slice(0, limits.seoDescription),
          })
        }}
      />
      {assist('description')}
      <ImageSelector
        entry={entry}
        imageChoices={imageChoices}
        onChange={(ogMediaId) => {
          onChange({ ogMediaId })
        }}
      />
    </VStack>
  )
}
