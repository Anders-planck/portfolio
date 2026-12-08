import { Selector } from '@astryxdesign/core/Selector'
import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type {
  SeoPageKey,
  SiteSettingsContent,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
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

function ImageSelector({
  page,
  entry,
  imageChoices,
  onChange,
}: {
  page: SeoPageKey
  entry: SeoContent[SeoPageKey]
  imageChoices: ImageChoices
  onChange: (ogMediaId: string | null) => void
}) {
  const choices = imageChoices.kind === 'ready' ? imageChoices.choices : []
  return (
    <Selector
      label={COPY.seoImage(COPY.pages[page])}
      isLabelHidden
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
  const change = (page: SeoPageKey, edit: Partial<SeoContent[SeoPageKey]>) => {
    onChange({ ...seo, [page]: { ...seo[page], ...edit } })
  }
  const rows = SEO_PAGES.map((page) => ({ page }))
  return (
    <CmsCard title={COPY.seoSection}>
      <Text type="supporting" as="p">
        {COPY.seoHint}
      </Text>
      <Table
        data={rows}
        idKey="page"
        columns={[
          {
            key: 'name',
            header: COPY.seoPageColumn,
            renderCell: ({ page }) => (
              <Text weight="bold">{COPY.pages[page]}</Text>
            ),
          },
          {
            key: 'title',
            header: COPY.seoTitleColumn,
            renderCell: ({ page }) => (
              <TextInput
                label={COPY.seoTitle(COPY.pages[page])}
                isLabelHidden
                description={COPY.titleCount(
                  seo[page].title.length,
                  limits.advisedTitle,
                )}
                value={seo[page].title}
                onChange={(title) => {
                  change(page, { title })
                }}
              />
            ),
          },
          {
            key: 'description',
            header: COPY.seoDescriptionColumn,
            renderCell: ({ page }) => (
              <TextInput
                label={COPY.seoDescription(COPY.pages[page])}
                isLabelHidden
                description={COPY.titleCount(
                  seo[page].description.length,
                  limits.advisedDescription,
                )}
                value={seo[page].description}
                onChange={(description) => {
                  change(page, { description })
                }}
              />
            ),
          },
          {
            key: 'image',
            header: COPY.seoImageColumn,
            renderCell: ({ page }) => (
              <ImageSelector
                page={page}
                entry={seo[page]}
                imageChoices={imageChoices}
                onChange={(ogMediaId) => {
                  change(page, { ogMediaId })
                }}
              />
            ),
          },
        ]}
      />
    </CmsCard>
  )
}
