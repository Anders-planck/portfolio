import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Item } from '@astryxdesign/core/Item'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'

import type {
  SeoPageKey,
  SiteSettingsContent,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { type BuiltInSeo, SEO_PAGES } from './seo-types'
import { toDescriptionBadge } from './to-description-badge'
import { toSeoTitle } from './to-seo-title'

const COPY = CMS_SITE_SETTINGS_MESSAGES

// The same ring as a `CmsRow`, whose rows are taller than the board's here.
const SELECTED_CLASS =
  'bg-(--cms-selected-color) inset-ring-2 inset-ring-(--cms-selected-ring) first:rounded-t-(--cms-list-inner-radius) last:rounded-b-(--cms-list-inner-radius)'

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
  const isPhone = useIsPhoneCms()
  return (
    <VStack gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.seoSection}
      </Heading>
      <CmsList label={COPY.seoSection}>
        {SEO_PAGES.map((page) => {
          const badge = toDescriptionBadge(page, seo[page].description, advised)
          return (
            <Item
              as="li"
              key={page}
              isSelected={openPage === page}
              onClick={() => {
                onOpen(page)
              }}
              className={`${openPage === page ? SELECTED_CLASS : 'bg-surface hover:bg-(--cms-row-hover)'} min-h-12.5 ${isPhone ? 'gap-2.5' : 'gap-3.5'} rounded-none px-3.5 py-1.5`}
              label={
                <Text type="body" weight="semibold">
                  {COPY.pages[page]}
                </Text>
              }
              description={
                <Text type="supporting" color="secondary">
                  {toSeoTitle(seo[page].title, builtIn[page].title)} ·{' '}
                  {COPY.seoRowImage(seo[page].ogMediaId !== null)}
                </Text>
              }
              endContent={
                <HStack gap={3} align="center" className="gap-3.5">
                  <Token color={badge.color} label={badge.label} />
                  {!isPhone && (
                    <HStack className="text-(--cms-faint-color)">
                      <CmsIcon name="chevron" />
                    </HStack>
                  )}
                </HStack>
              }
            />
          )
        })}
      </CmsList>
    </VStack>
  )
}
