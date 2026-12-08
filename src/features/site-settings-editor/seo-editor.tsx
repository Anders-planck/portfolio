import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type {
  SeoPageKey,
  SiteSettingsContent,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/** The pages of the SEO table, in the order of the mockup. */
const SEO_PAGES: readonly SeoPageKey[] = [
  'home',
  'projects',
  'project',
  'careerPath',
  'notes',
  'note',
  'notFound',
]

/** The Media images an Open Graph image can be, as the Media read stands. */
export type ImageChoices =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | {
      kind: 'ready'
      choices: readonly { mediaId: string; fileName: string }[]
    }

type SeoContent = SiteSettingsContent['seo']

/**
 * SEO per page and language (cms-navigazione): title, description and Open
 * Graph image of Home, Lavori, Percorso, Note, the Progetto and Nota
 * templates, and the 404. A blank text leaves the page its own; the counters
 * show the length advised for search results.
 */
export function SeoEditor({
  seo,
  limits,
  imageChoices,
  onChange,
}: {
  seo: SeoContent
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  onChange: (seo: SeoContent) => void
}) {
  const choices = imageChoices.kind === 'ready' ? imageChoices.choices : []
  const change = (page: SeoPageKey, edit: Partial<SeoContent[SeoPageKey]>) => {
    onChange({ ...seo, [page]: { ...seo[page], ...edit } })
  }
  return (
    <Section>
      <VStack gap={6}>
        <Heading level={2}>{COPY.seoSection}</Heading>
        <Text type="supporting" as="p">
          {COPY.seoHint}
        </Text>
        {SEO_PAGES.map((page) => {
          const name = COPY.pages[page]
          const entry = seo[page]
          return (
            <VStack key={page} gap={3}>
              <Heading level={3}>{name}</Heading>
              <TextInput
                label={COPY.seoTitle(name)}
                description={COPY.titleCount(
                  entry.title.length,
                  limits.advisedTitle,
                )}
                value={entry.title}
                onChange={(title) => {
                  change(page, { title })
                }}
              />
              <TextInput
                label={COPY.seoDescription(name)}
                description={COPY.titleCount(
                  entry.description.length,
                  limits.advisedDescription,
                )}
                value={entry.description}
                onChange={(description) => {
                  change(page, { description })
                }}
              />
              <Selector
                label={COPY.seoImage(name)}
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
                onChange={(value) => {
                  change(page, { ogMediaId: value })
                }}
              />
            </VStack>
          )
        })}
      </VStack>
    </Section>
  )
}
