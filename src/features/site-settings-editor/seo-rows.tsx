import { Heading } from '@astryxdesign/core/Heading'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'

import type {
  SeoPageKey,
  SiteSettingsContent,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { type BuiltInSeo, SEO_PAGES } from './seo-types'
import { toDescriptionBadge } from './to-description-badge'
import { toSeoTitle } from './to-seo-title'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/**
 * SEO per page and language: the title each page has and the length of its
 * stored description. A row opens in the panel.
 */
export function SeoRows({
  seo,
  builtIn,
  advised,
  openPage,
  onOpen,
}: {
  seo: SiteSettingsContent['seo']
  builtIn: BuiltInSeo
  advised: number
  openPage: SeoPageKey | undefined
  onOpen: (page: SeoPageKey) => void
}) {
  return (
    <VStack gap={2} className="gap-2.5">
      <Heading level={3} accessibilityLevel={2}>
        {COPY.seoSection}
      </Heading>
      <CmsList label={COPY.seoSection}>
        {SEO_PAGES.map((page) => {
          const badge = toDescriptionBadge(page, seo[page].description, advised)
          return (
            <CmsRow
              key={page}
              title={COPY.pages[page]}
              description={toSeoTitle(seo[page].title, builtIn[page].title)}
              end={<Token color={badge.color} label={badge.label} />}
              hasChevron
              isSelected={openPage === page}
              onClick={() => {
                onOpen(page)
              }}
            />
          )
        })}
      </CmsList>
    </VStack>
  )
}
