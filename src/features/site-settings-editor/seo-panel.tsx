import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import type { ReactNode } from 'react'

import type {
  SeoPageKey,
  SiteSettingsContent,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import {
  ASSISTED_PAGES,
  type BuiltInSeo,
  type ImageChoices,
  type SeoAssistRequest,
} from './seo-types'
import { toSeoTitle } from './to-seo-title'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type Entry = SiteSettingsContent['seo'][SeoPageKey]

/** The page as a search result would show it. */
function SearchResult({
  page,
  entry,
  builtInTitle,
}: {
  page: SeoPageKey
  entry: Entry
  builtInTitle: string
}) {
  const fromDocument = {
    project: COPY.seoFromSubtitle,
    note: COPY.seoFromSummary,
  } as Partial<Record<SeoPageKey, string>>
  const written = entry.description.trim()
  const description = written === '' ? fromDocument[page] : written
  return (
    <CmsBox>
      <VStack gap={1}>
        <Text type="body" size="xsm">
          {COPY.seoBreadcrumb(COPY.seoPaths[page])}
        </Text>
        <Text type="large" className="text-on-info-muted">
          {toSeoTitle(entry.title, builtInTitle)}
        </Text>
        <Text
          type="body"
          size="sm"
          {...(description === undefined && { className: 'text-on-warning-muted' })}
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

function toDescriptionHint(length: number, limits: SiteSettingsLimits) {
  return length === 0
    ? COPY.descriptionEmpty(limits.seoDescription, limits.advisedDescription)
    : COPY.descriptionCount(length, limits.advisedDescription)
}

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
  return (
    <Selector
      label={COPY.seoImage}
      description={COPY.seoImageHint}
      placeholder={
        imageChoices.kind === 'loading'
          ? COPY.seoImageLoading
          : COPY.seoImagePlaceholder
      }
      emptyText={COPY.seoImageEmpty}
      options={choices.map(({ mediaId, fileName }) => ({
        value: mediaId,
        label: fileName,
      }))}
      value={entry.ogMediaId}
      hasClear
      isDisabled={imageChoices.kind !== 'ready'}
      {...(imageChoices.kind === 'failed' && {
        disabledMessage: COPY.seoImageFailed,
      })}
      onChange={onChange}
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
  limits,
  imageChoices,
  renderAssistant,
  onChange,
}: {
  page: SeoPageKey
  entry: Entry
  builtIn: BuiltInSeo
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
    <VStack gap={4}>
      <SearchResult
        page={page}
        entry={entry}
        builtInTitle={builtIn[page].title}
      />
      <TextInput
        label={COPY.seoTitle}
        description={toTitleHint(
          entry.title.length,
          page === 'project' || page === 'note',
          limits,
        )}
        value={entry.title}
        onChange={(title) => {
          onChange({ title: title.slice(0, limits.seoTitle) })
        }}
      />
      {assist('title')}
      <TextArea
        label={COPY.seoDescription}
        description={toDescriptionHint(entry.description.length, limits)}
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
