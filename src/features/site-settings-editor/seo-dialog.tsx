import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Layout, LayoutContent, VStack } from '@astryxdesign/core/Layout'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Fragment, type ReactNode } from 'react'

import type {
  SeoPageKey,
  SiteSettingsContent,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import {
  ASSISTED_PAGES,
  type ImageChoices,
  type SeoAssistRequest,
} from './seo-types'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type Entry = SiteSettingsContent['seo'][SeoPageKey]

function ImageSelector({
  page,
  entry,
  imageChoices,
  onChange,
}: {
  page: SeoPageKey
  entry: Entry
  imageChoices: ImageChoices
  onChange: (ogMediaId: string | null) => void
}) {
  const choices = imageChoices.kind === 'ready' ? imageChoices.choices : []
  return (
    <Selector
      label={COPY.seoImage(COPY.pages[page])}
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
      {...(imageChoices.kind === 'failed'
        ? { disabledMessage: COPY.seoImageFailed }
        : {})}
      onChange={onChange}
    />
  )
}

function SeoTexts({
  name,
  entry,
  limits,
  onChange,
}: {
  name: string
  entry: Entry
  limits: SiteSettingsLimits
  onChange: (edit: Partial<Entry>) => void
}) {
  return (
    <>
      <TextInput
        label={COPY.seoTitle(name)}
        description={COPY.titleCount(entry.title.length, limits.advisedTitle)}
        value={entry.title}
        onChange={(title) => {
          onChange({ title: title.slice(0, limits.seoTitle) })
        }}
      />
      <TextArea
        label={COPY.seoDescription(name)}
        description={COPY.titleCount(
          entry.description.length,
          limits.advisedDescription,
        )}
        value={entry.description}
        onChange={(description) => {
          onChange({
            description: description.slice(0, limits.seoDescription),
          })
        }}
      />
    </>
  )
}

/**
 * One row of "SEO per pagina" being written, in the language being edited:
 * title, description and Open Graph image, saved as they are typed, with the
 * assistant for the two texts.
 */
export function SeoDialog({
  page,
  localeName,
  entry,
  limits,
  imageChoices,
  renderAssistant,
  onChange,
  onClose,
}: {
  page: SeoPageKey
  localeName: string
  entry: Entry
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  renderAssistant?: ((request: SeoAssistRequest) => ReactNode) | undefined
  onChange: (edit: Partial<Entry>) => void
  onClose: () => void
}) {
  const name = COPY.pages[page]
  const isTemplate = page === 'project' || page === 'note'
  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose()
        }
      }}
      purpose="info"
    >
      <Layout
        header={
          <DialogHeader
            title={COPY.seoDialogTitle(name, localeName)}
            onOpenChange={onClose}
          />
        }
        content={
          <LayoutContent>
            <VStack gap={4}>
              {isTemplate ? (
                <Text type="supporting" as="p">
                  {COPY.seoTemplateHint}
                </Text>
              ) : null}
              <SeoTexts
                name={name}
                entry={entry}
                limits={limits}
                onChange={onChange}
              />
              <ImageSelector
                page={page}
                entry={entry}
                imageChoices={imageChoices}
                onChange={(ogMediaId) => {
                  onChange({ ogMediaId })
                }}
              />
              {(ASSISTED_PAGES.includes(page)
                ? (['title', 'description'] as const)
                : []
              ).map((part) => (
                <Fragment key={part}>
                  {renderAssistant?.({
                    page,
                    part,
                    currentText: entry[part],
                    onApply: (text) => {
                      onChange({ [part]: text })
                    },
                  })}
                </Fragment>
              ))}
            </VStack>
          </LayoutContent>
        }
      />
    </Dialog>
  )
}
