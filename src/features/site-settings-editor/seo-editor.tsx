import { Link } from '@astryxdesign/core/Link'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useState } from 'react'

import type {
  SeoPageKey,
  SiteSettingsContent,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { SeoDialog } from './seo-dialog'
import {
  type BuiltInSeo,
  type ImageChoices,
  SEO_PAGES,
  type SeoAssistRequest,
} from './seo-types'
import { toDescriptionBadge } from './to-description-badge'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type SeoContent = SiteSettingsContent['seo']

function toImageName(mediaId: string | null, imageChoices: ImageChoices) {
  const image =
    imageChoices.kind === 'ready'
      ? imageChoices.choices.find((choice) => choice.mediaId === mediaId)
      : undefined
  return image?.fileName
}

function SeoRow({
  page,
  entry,
  builtInTitle,
  advised,
  imageName,
  onEdit,
}: {
  page: SeoPageKey
  entry: SeoContent[SeoPageKey]
  builtInTitle: string
  advised: number
  imageName: string | undefined
  onEdit: () => void
}) {
  const badge = toDescriptionBadge(page, entry.description, advised)
  return (
    <TableRow onClick={onEdit}>
      <TableCell>
        <Link
          color="primary"
          label={COPY.seoEdit(COPY.pages[page])}
          onClick={onEdit}
        >
          <Text weight="bold">{COPY.pages[page]}</Text>
        </Link>
      </TableCell>
      <TableCell>
        <Text>
          {(entry.title || builtInTitle).replaceAll(
            '{title}',
            COPY.seoTitlePlaceholder,
          )}
        </Text>
      </TableCell>
      <TableCell>
        <Token color={badge.color} label={badge.label} />
      </TableCell>
      <TableCell>
        {imageName === undefined ? (
          <Text>{COPY.seoNoImage}</Text>
        ) : (
          <Text type="code">{imageName}</Text>
        )}
      </TableCell>
    </TableRow>
  )
}

/**
 * SEO per page and language (cms-navigazione): the title each page has, the
 * length of its stored description and its Open Graph image, for Home,
 * Lavori, Percorso, Note, the Progetto and Nota templates and the 404. A row
 * opens to be written.
 */
export function SeoEditor({
  seo,
  builtIn,
  localeName,
  limits,
  imageChoices,
  renderAssistant,
  onChange,
}: {
  seo: SeoContent
  builtIn: BuiltInSeo
  /** The language being edited, as the dialog names it. */
  localeName: string
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  renderAssistant?: ((request: SeoAssistRequest) => ReactNode) | undefined
  onChange: (seo: SeoContent) => void
}) {
  const [editing, setEditing] = useState<SeoPageKey | null>(null)
  return (
    <CmsCard title={COPY.seoSection}>
      <Table dividers="none">
        <TableHeader>
          <TableRow isHeaderRow>
            <TableHeaderCell scope="col">{COPY.seoPageColumn}</TableHeaderCell>
            <TableHeaderCell scope="col">{COPY.seoTitleColumn}</TableHeaderCell>
            <TableHeaderCell scope="col">
              {COPY.seoDescriptionColumn}
            </TableHeaderCell>
            <TableHeaderCell scope="col">{COPY.seoImageColumn}</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {SEO_PAGES.map((page) => (
            <SeoRow
              key={page}
              page={page}
              entry={seo[page]}
              builtInTitle={builtIn[page].title}
              advised={limits.advisedDescription}
              imageName={toImageName(seo[page].ogMediaId, imageChoices)}
              onEdit={() => {
                setEditing(page)
              }}
            />
          ))}
        </TableBody>
      </Table>
      {editing === null ? null : (
        <SeoDialog
          page={editing}
          localeName={localeName}
          entry={seo[editing]}
          limits={limits}
          imageChoices={imageChoices}
          renderAssistant={renderAssistant}
          onChange={(edit) => {
            onChange({ ...seo, [editing]: { ...seo[editing], ...edit } })
          }}
          onClose={() => {
            setEditing(null)
          }}
        />
      )}
    </CmsCard>
  )
}
